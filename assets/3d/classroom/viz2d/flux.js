/* ENG-EMT-001 · viz2d/flux.js
   2D Engine 4 · Flux / field-line / rotating-arrow diagram.
   Scenes: conductor (end on), coil (cut in half, side on), magnets. */
(function (root) {
  'use strict';
  var ECD = root.ECD = root.ECD || {};
  var M = ECD.model, V = ECD.viz, P = ECD.palette, TAU = Math.PI * 2;

  function circle(ctx, x, y, r, fill, stroke, width) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width || 1.5; ctx.stroke(); }
  }

  // Dot = towards you, cross = away from you.
  function conductorEnd(ctx, x, y, r, c) {
    circle(ctx, x, y, r, P.copper, P.copperDark, Math.max(1.5, r * 0.1));
    ctx.strokeStyle = '#fff';
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(2, r * 0.18);
    if (c > 0) circle(ctx, x, y, r * 0.28, '#fff');
    if (c < 0) {
      var k = r * 0.45;
      ctx.beginPath();
      ctx.moveTo(x - k, y - k); ctx.lineTo(x + k, y + k);
      ctx.moveTo(x + k, y - k); ctx.lineTo(x - k, y + k);
      ctx.stroke();
    }
  }

  function shaft(ctx, x0, y0, x1, y1, colour, width) {
    var a = Math.atan2(y1 - y0, x1 - x0), s = width * 2;
    ctx.lineCap = 'round';
    [['#fff', width + 4, s + 2.5], [colour, width, s]].forEach(function (l) {
      ctx.strokeStyle = l[0];
      ctx.lineWidth = l[1];
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1 - Math.cos(a) * s * 0.6, y1 - Math.sin(a) * s * 0.6);
      ctx.stroke();
      V.head(ctx, x1, y1, x1 - x0, y1 - y0, l[2], l[0]);
    });
  }

  /* ---------- right hand for the grip rule ----------
     Drawn in its own units: rod up the middle of x = 295, y down, thumb towards -y.
     Palm side of a RIGHT hand towards you: wrist from the lower right, thumb to the right of the rod,
     fingers coming round from the left in front of it.
     Only ever rotated. Mirroring it would turn it into a left hand. */
  var ROD = { x: 295, y: 625, half: 555, r: 32, tilt: 0.3, unit: 360 }; // unit: drawing units to one "size"
  var RING = { y: 1075, rx: 200, ry: 56 };
  // Extents either side of the rod, in sizes, used to centre the whole grip.
  var GRIP = { half: ROD.half / ROD.unit, shift: 0.29 };
  // Shade, body and light of each rod, as [r, g, b].
  var COPPER = [[104, 44, 12], [201, 111, 51], [250, 200, 160]];
  var STEEL = [[84, 96, 104], [164, 175, 181], [246, 249, 250]];
  var SKIN = '#edbf95', LIGHT = '255,235,214', WARM = '196,122,76', DEEP = '112,60,32';

  // Thumb, fleshy base of the thumb, palm and wrist.
  var BODY = 'M150 640C100 560 60 520 62 486C68 440 112 417 168 417C232 417 300 428 350 437C348 398 334 350 323 300C313 258 312 212 320 176C328 138 350 113 374 113C393 113 399 132 399 160' +
    'C399 190 408 212 420 240C430 262 437 276 444 296C462 336 492 372 512 404C530 434 538 478 549 524C560 570 570 612 580 648C590 690 612 722 650 742C715 774 800 816 900 872L760 1132' +
    'C690 1078 610 1018 540 996C490 982 410 976 345 966C300 958 250 942 205 922C170 906 140 890 130 860Z';
  // Little finger first, so each finger overlaps the one below it. n: nail centre, width, height and tilt.
  var FINGERS = [
    { d: 'M90 795C130 802 180 806 228 803C262 800 282 793 302 794C321 797 330 810 328 827C326 847 311 861 287 871C255 886 220 899 180 901C145 900 116 886 97 868C80 853 72 839 72 824C73 810 80 799 90 795Z', n: [298, 825, 46, 46, -0.13], j: [206, 846, 30] },
    { d: 'M74 684C110 692 160 704 215 709C260 710 300 700 326 701C347 705 356 723 355 742C353 765 336 780 308 788C270 800 225 807 175 805C135 803 105 796 85 788C57 776 41 757 41 732C42 708 55 690 74 684Z', n: [321, 740, 52, 57, -0.08], j: [214, 757, 36] },
    { d: 'M80 557C100 558 125 568 150 578C190 592 225 597 262 599C300 601 328 607 343 628C355 645 354 672 341 687C325 702 290 707 250 711C200 714 150 706 110 696C95 692 80 688 70 682C48 668 37 645 38 620C40 590 58 566 80 557Z', n: [319, 654, 53, 61, 0.02], j: [212, 654, 40] },
    { d: 'M206 486C240 486 275 497 300 515C318 529 325 547 321 565C316 584 298 591 272 593C225 596 185 590 145 576C118 566 97 560 82 552C58 538 47 518 49 496C51 464 78 434 116 428C142 432 170 466 206 486Z', n: [286, 552, 51, 51, 0.1], j: [196, 536, 38] }
  ];

  function tone(ramp, v) {
    var k = Math.max(0, Math.min(1, v)) * 2, i = k < 1 ? 0 : 1, t = k - i;
    return 'rgb(' + ramp[i].map(function (c, n) { return Math.round(c + (ramp[i + 1][n] - c) * t); }).join(',') + ')';
  }

  // Paints the still part of the grip (hand and rod) once for each size and direction. s is -1 when the thumb
  // points away from the end you see, so the open end of the rod stays put and only the hand turns over.
  function paintGrip(k, turn, s, rod) {
    var half = Math.ceil(680 * k), layer = document.createElement('canvas'), g;
    layer.width = layer.height = 2 * half;
    g = layer.getContext('2d');
    var cos = Math.cos(turn), sin = Math.sin(turn), far = 4 * half;
    function frame(dx) { // drawing units to layer pixels, moved sideways by dx pixels
      g.setTransform(k * cos, k * sin, -k * sin, k * cos, half + dx - k * (ROD.x * cos - ROD.y * sin), half - k * (ROD.x * sin + ROD.y * cos));
    }
    function rgba(rgb, a) { return 'rgba(' + rgb + ',' + a + ')'; }
    // Airbrush: only the blurred shadow of a mark lands on the layer. up moves it towards the light, which stays
    // at the top left of the screen whichever way the hand is turned. width 0 fills the mark.
    function soft(mark, width, colour, blur, up, inside) {
      g.save();
      if (inside) g.clip(inside);
      frame(-far);
      g.shadowColor = colour;
      g.shadowBlur = blur * k;
      g.shadowOffsetX = far - 0.5 * (up || 0) * k;
      g.shadowOffsetY = -0.85 * (up || 0) * k;
      g.fillStyle = g.strokeStyle = '#000';
      g.lineWidth = width;
      if (width) g.stroke(mark); else g.fill(mark, 'evenodd');
      g.restore();
    }
    function line(d, width, colour) {
      g.lineWidth = Math.max(width, 0.7 / k);
      g.strokeStyle = colour;
      g.stroke(typeof d === 'string' ? new Path2D(d) : d);
    }
    // Skin with rounded edges: dark away from the light, warm all round, bright towards the light.
    function flesh(shape, depth) {
      var outside = new Path2D('M-900 -900H2100V2100H-900Z');
      outside.addPath(shape);
      g.fillStyle = SKIN;
      g.fill(shape);
      soft(outside, 0, rgba(WARM, 0.6), depth * 1.5, 0, shape);
      soft(outside, 0, rgba(WARM, 0.8), depth * 1.5, depth * 0.55, shape);
      soft(outside, 0, rgba(LIGHT, 0.55), depth * 0.9, -depth * 0.3, shape);
      soft(outside, 0, rgba(DEEP, 0.5), depth * 0.4, depth * 0.1, shape);
    }

    function body() {
      var b = new Path2D(BODY);
      function mark(d, width, rgb, a, blur) { soft(new Path2D(d), width, rgba(rgb, a), blur, 0, b); }
      flesh(b, 44);
      mark('M366 176C362 240 384 316 412 380', 30, LIGHT, 0.6, 34);
      mark('M440 470C462 540 474 600 470 670', 92, LIGHT, 0.75, 80); // mound at the base of the thumb
      mark('M344 446C330 540 334 690 384 772C424 820 500 828 560 782', 26, WARM, 0.75, 34);
      mark('M338 440C330 560 334 690 350 800', 30, DEEP, 0.5, 34); // hollow of the palm behind the rod
      mark('M410 884C450 896 480 900 500 916', 60, LIGHT, 0.45, 50); // heel of the hand
      mark('M524 880C512 916 510 950 516 990', 12, WARM, 0.8, 16);
      mark('M556 872C620 900 690 940 760 984', 14, WARM, 0.45, 30); // tendons at the wrist
      mark('M560 906C620 934 690 976 750 1020', 16, LIGHT, 0.45, 26);
      mark('M640 790C700 818 760 850 820 884', 40, LIGHT, 0.5, 44);
      mark('M168 452C200 470 230 478 262 474', 34, WARM, 0.75, 26); // index finger going behind the rod
      line('M374 768C404 806 462 818 522 792', 2.2, rgba(DEEP, 0.4));
      line('M525 884C514 916 512 948 517 978', 2.2, rgba(DEEP, 0.4));
      line('M353 446C342 470 336 506 335 548M343 440C338 452 333 462 330 476', 2.4, rgba(DEEP, 0.5));
      line('M214 434C225 448 227 468 224 486M196 440C206 450 211 462 211 474', 2.2, rgba(DEEP, 0.38));
      line('M434 278C424 272 416 270 408 272M441 292C430 285 421 283 413 286M446 304C438 299 431 297 425 298', 2.2, rgba(DEEP, 0.4)); // thumb joint
      line('M326 312C334 304 344 301 354 303', 2.2, rgba(DEEP, 0.35));
      var nail = new Path2D('M390 124C382 132 379 150 381 168C383 182 388 190 393 189C397 187 399 182 399 174L399 152C398 136 395 125 390 124Z'); // seen edge on
      soft(nail, 4, rgba(DEEP, 0.35), 8, 0, b);
      g.fillStyle = '#ebd5ba';
      g.fill(nail);
      line(nail, 1.4, rgba(DEEP, 0.3));
      line(b, 3, rgba(DEEP, 0.6));
    }

    function wire() {
      var cap = ROD.r * ROD.tilt, x0 = ROD.x - ROD.r, x1 = ROD.x + ROD.r, top = ROD.y - ROD.half + cap, low = ROD.y + ROD.half - cap;
      var across = g.createLinearGradient(x0, 0, x1, 0), lit = -0.5 * cos - 0.85 * sin;
      [-1, -0.8, -0.5, -0.2, 0.1, 0.4, 0.7, 1].forEach(function (u) {
        across.addColorStop((u + 1) / 2, tone(rod, 0.06 + 0.72 * Math.sqrt(1 - u * u) + 0.42 * lit * u + (Math.abs(u - lit * 0.5) < 0.16 ? 0.16 : 0)));
      });
      g.beginPath();
      g.ellipse(ROD.x, top, ROD.r, cap, 0, Math.PI, 0);
      g.ellipse(ROD.x, low, ROD.r, cap, 0, 0, Math.PI);
      g.closePath();
      g.fillStyle = across;
      g.fill();
      g.lineWidth = Math.max(3.5, 0.9 / k);
      g.strokeStyle = tone(rod, -1);
      g.stroke();
      g.beginPath();
      g.ellipse(ROD.x, s > 0 ? top : low, ROD.r, cap, 0, 0, TAU); // the end you can see
      g.fillStyle = tone(rod, 0.8);
      g.fill();
      g.stroke();
    }

    function nail(n) {
      var w = n[2] / 2, h = n[3] / 2, m = new DOMMatrix().translateSelf(n[0], n[1]).rotateSelf(n[4] * 180 / Math.PI), p = new Path2D(), bed;
      // Rounded cuticle on the left, slightly flatter free edge near the fingertip on the right.
      p.addPath(new Path2D('M' + [-w * 0.35, -h * 0.94] + 'C' + [-w * 0.95, -h * 0.86, -w, -h * 0.4, -w, 0] + 'C' + [-w, h * 0.4, -w * 0.95, h * 0.86, -w * 0.35, h * 0.94] +
        'C' + [w * 0.2, h, w * 0.6, h * 0.94, w * 0.8, h * 0.7] + 'C' + [w * 1.05, h * 0.35, w * 1.05, -h * 0.35, w * 0.8, -h * 0.7] + 'C' + [w * 0.6, -h * 0.94, w * 0.2, -h, -w * 0.35, -h * 0.94] + 'Z'), m);
      soft(p, 9, rgba(DEEP, 0.5), 9);
      bed = g.createLinearGradient(n[0] - w, 0, n[0] + w, 0);
      bed.addColorStop(0, '#f2e5d1');
      bed.addColorStop(0.25, '#e5d0b6');
      bed.addColorStop(0.8, '#edd8c0');
      bed.addColorStop(0.9, '#f7edde');
      g.fillStyle = bed;
      g.fill(p);
      soft(new Path2D('M' + [n[0] - w * 0.5, n[1] - h * 0.42] + 'L' + [n[0] + w * 0.45, n[1] - h * 0.48]), h * 0.3, 'rgba(255,255,255,0.6)', 7, 0, p);
      line(p, 2.4, rgba(DEEP, 0.62));
    }

    g.lineCap = g.lineJoin = 'round';
    frame(0);
    body();
    // The forearm fades out instead of stopping at a cuff.
    g.globalCompositeOperation = 'destination-out';
    var fade = g.createLinearGradient(630, 852, 775, 932);
    fade.addColorStop(0, 'rgba(0,0,0,0)');
    fade.addColorStop(0.5, 'rgba(0,0,0,0.5)');
    fade.addColorStop(1, '#000');
    g.fillStyle = fade;
    g.fillRect(560, 560, 900, 900);
    g.globalCompositeOperation = 'source-atop';
    var bar = new Path2D('M263 420H327V960H263Z');
    soft(bar, 0, rgba(DEEP, 0.55), 26, -6); // shadow of the rod on the palm
    g.globalCompositeOperation = 'source-over';
    // The upper thumb rests just in front of the edge of the rod, so the rod is left out there.
    g.save();
    g.clip(new Path2D('M0 398H600V1300H0Z'));
    wire();
    g.restore();
    g.save();
    g.clip(new Path2D('M0 0H600V402H0Z'));
    g.clip(new Path2D('M-900 -900H2100V2100H-900Z' + BODY), 'evenodd');
    wire();
    g.globalCompositeOperation = 'source-atop';
    soft(new Path2D(BODY), 0, rgba(DEEP, 0.6), 18);
    g.restore();
    g.save();
    g.clip(new Path2D('M300 60H340V400H300Z'));
    line(new Path2D(BODY), 3, rgba(DEEP, 0.6));
    g.restore();

    FINGERS.forEach(function (f) {
      var p = new Path2D(f.d), j = f.j;
      g.globalCompositeOperation = 'source-atop'; // contact shadow on whatever is already there
      soft(p, 0, rgba(DEEP, 0.6), 20, -5);
      soft(p, 4, rgba(DEEP, 0.55), 8);
      g.globalCompositeOperation = 'source-over';
      flesh(p, 34);
      soft(new Path2D('M' + [j[0] - 100, j[1] - j[2] * 0.3] + 'Q' + [j[0] - 40, j[1] - j[2] * 0.2, j[0] + 30, j[1] - j[2] * 0.25]), j[2] * 0.7, rgba(LIGHT, 0.6), 26, 0, p);
      line('M' + [j[0] + 4, j[1] - j[2] * 0.55] + 'q' + [-9, j[2] * 0.5, 0, j[2]], 1.8, rgba(DEEP, 0.16));
      line(p, 3, rgba(DEEP, 0.6));
      nail(f.n);
    });
    return { canvas: layer, half: half };
  }

  // Animation redraws many times a second, so the finished artwork is kept and reused.
  var painted = new Map();
  function gripLayer(k, turn, s, rod) {
    var key = [k.toFixed(4), turn.toFixed(2), rod === STEEL].join();
    if (!painted.has(key)) {
      if (painted.size > 7) painted.clear();
      painted.set(key, paintGrip(k, turn, s, rod));
    }
    return painted.get(key);
  }

  // x, y is the middle of the rod. turn: 0 thumb up, PI down, PI / 2 right, -PI / 2 left.
  function hand(ctx, x, y, size, turn, colours, rod) {
    var cos = Math.cos(turn), sin = Math.sin(turn), u = size / ROD.unit, s = turn < 0 || turn > 2 ? -1 : 1;
    var wide = Math.max(3.5, Math.min(5.5, size * 0.075));
    function at(px, py) {
      px = (px - ROD.x) * u; py = (py - ROD.y) * u;
      return [x + px * cos - py * sin, y + px * sin + py * cos];
    }
    /* Curved arrow round the rod beyond the little finger, the same way round as the fingers.
       deg: 0 right, 90 nearest you, 180 left, 270 behind the rod. The near side always runs from the finger
       knuckles to the fingertips. s keeps it on the same side of the screen when the hand turns over. */
    function ring(deg) {
      var a = deg * Math.PI / 180;
      return at(ROD.x + RING.rx * Math.cos(a), RING.y + (s < 0 ? 24 : 0) + s * RING.ry * Math.sin(a)); // turned over, the near side is next to the wrist: leave more room
    }
    function arc(from, to) {
      [['#fff', wide + 2.5], [colours.fingers, wide]].forEach(function (l) {
        ctx.beginPath();
        for (var d = from; d <= to; d += 5) ctx.lineTo.apply(ctx, ring(d));
        ctx.lineCap = 'butt';
        ctx.lineJoin = 'round';
        ctx.lineWidth = l[1];
        ctx.strokeStyle = l[0];
        ctx.stroke();
      });
    }
    ctx.save();
    arc(175, 365);
    var m = ctx.getTransform(), art = gripLayer(u * m.a, turn, s, rod);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(art.canvas, Math.round(m.a * x + m.e) - art.half, Math.round(m.d * y + m.f) - art.half);
    ctx.setTransform(m);
    arc(0, 180);
    var tip = ring(56), back = ring(64);
    V.head(ctx, tip[0], tip[1], tip[0] - back[0], tip[1] - back[1], wide * 2.2 + 2.5, '#fff');
    V.head(ctx, tip[0], tip[1], tip[0] - back[0], tip[1] - back[1], wide * 2.2, colours.fingers);
    var a = at(545, 330), b = at(545, 118);
    shaft(ctx, a[0], a[1], b[0], b[1], colours.thumb, wide);
    ctx.restore();
  }

  function flowLine(ctx, pts, phase, heads, size, colour) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = 1.8;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
    ctx.stroke();
    for (var k = 0; k < heads; k++) {
      var i = Math.max(1, Math.min(pts.length - 1, Math.round((phase + k / heads) % 1 * (pts.length - 1))));
      V.head(ctx, pts[i][0], pts[i][1], pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], size, colour);
    }
  }

  function conductor(ctx, w, h, s, d, preset) {
    var wide = w >= 500, small = w < 340;
    var cx = !s.grip ? w / 2 : wide ? w * 0.36 : w / 2;
    var cy = !s.grip || wide ? h * 0.5 : h * 0.285;
    var R = !s.grip ? Math.min(w, h) * 0.43 : wide ? Math.min(w * 0.33, h * 0.44) : Math.min(w * 0.44, h * 0.265);
    var r0 = R * 0.17, level = M.ringLevel(d.ampsShown), count = 6, arrows = preset.arrowsPerRing;

    if (d.circ) {
      for (var k = 0; k < count; k++) {
        var alpha = Math.min(1, level - k);
        if (alpha <= 0) break;
        // Gaps widen outwards: the field is strongest close to the conductor.
        var r = R * (0.3 + 0.7 * Math.pow(k / (count - 1), 1.1));
        ctx.globalAlpha = alpha;
        circle(ctx, cx, cy, r, null, P.field, 2);
        for (var q = 0; q < arrows; q++) {
          var a = M.ringPoint(s.angle + q * 360 / arrows, d.circ);
          V.head(ctx, cx + a.x * r, cy - a.y * r, a.tx, -a.ty, q ? 7 : 11, P.field);
        }
        ctx.globalAlpha = 1;
      }
    }
    conductorEnd(ctx, cx, cy, r0, d.circ);
    if (!d.circ) V.label(ctx, 'No current, no field', cx, cy + r0 + 22, { colour: P.soft });

    if (!s.grip) return;
    var size = wide ? Math.min(w * 0.1, h * 0.2) : Math.min(w * 0.15, h * 0.107);
    var hx = wide ? w * 0.84 : w * 0.27, hy = wide ? h * 0.42 : h * 0.775;
    var fs = small ? 13 : 14;
    if (!d.circ) {
      V.label(ctx, 'Turn the current up', hx, hy - 10, { size: fs, colour: P.soft, align: wide ? 'center' : 'left' });
      V.label(ctx, 'to use the grip rule', hx, hy + 10, { size: fs, colour: P.soft, align: wide ? 'center' : 'left' });
      return;
    }
    var rx = hx - d.circ * GRIP.shift * size; // the wrist is on one side of the rod, so the rod sits off centre
    hand(ctx, rx, hy, size, d.circ > 0 ? 0 : Math.PI, { thumb: P.current, fingers: P.field }, COPPER);
    var top = hy - size * GRIP.half - 13, low = hy + size * GRIP.half + 13;
    V.label(ctx, 'Your end', rx, top, { size: 13, colour: P.soft });
    V.label(ctx, 'Far end', rx, low, { size: 13, colour: P.soft });
    if (wide) {
      V.label(ctx, 'Thumb = current', hx, low + 26, { size: 15, weight: 700, colour: P.current });
      V.label(ctx, 'Fingers = field', hx, low + 47, { size: 15, weight: 700, colour: P.field });
    } else {
      var tx = w * 0.53;
      V.label(ctx, 'Thumb = current', tx, hy - 14, { size: fs, weight: 700, colour: P.current, align: 'left' });
      V.label(ctx, 'Fingers = field', tx, hy + 10, { size: fs, weight: 700, colour: P.field, align: 'left' });
    }
  }

  function coil(ctx, w, h, s, d, preset) {
    var gripRoom = s.grip ? 0.3 : 0;
    // Allow the arrowheads on the outermost loop to clear the stage and grip.
    var cx = w / 2, cy = h * (1 - gripRoom) / 2, k = Math.min(w / 4.9, (cy - 8) / 2.1);
    var C = M.COIL;
    function X(x) { return cx + x * k; }
    function Y(y) { return cy - y * k; }

    ctx.fillStyle = '#dbe2e5';
    ctx.strokeStyle = P.steel;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.rect(X(-C.coreHalf), Y(C.coreRadius), 2 * C.coreHalf * k, 2 * C.coreRadius * k);
    ctx.fill();
    ctx.stroke();
    if (d.circ) {
      var level = M.coilLevel(d.mmf);
      M.coilLoops().forEach(function (loop, i) {
        var alpha = Math.min(1, level - i);
        if (alpha <= 0) return;
        ctx.globalAlpha = alpha;
        [1, -1].forEach(function (side) {
          flowLine(ctx, loop.map(function (p) { return [X(p[0] * d.circ), Y(p[1] * side)]; }), (s.angle / 360 + i * 0.17) % 1, preset.arrowsPerLoop, 7, P.field);
        });
        ctx.globalAlpha = 1;
      });
    }
    for (var t = 0; t < C.drawnTurns; t++) {
      var x = -C.half + 2 * C.half * (t + 0.5) / C.drawnTurns;
      conductorEnd(ctx, X(x), Y(C.radius), k * 0.115, d.circ);
      conductorEnd(ctx, X(x), Y(-C.radius), k * 0.115, -d.circ);
    }
    V.poleTag(ctx, w, X(C.coreHalf + 0.28), Y(0), 'A', d.poles.A);
    V.poleTag(ctx, w, X(-C.coreHalf - 0.28), Y(0), 'B', d.poles.B);

    if (!s.grip) return;
    var size = Math.min(h * gripRoom * 0.42, w * 0.15), hy = h * (1 - gripRoom / 2), hx = w < 500 ? w * 0.26 : w * 0.34;
    if (!d.circ) { V.label(ctx, 'No current, no poles', w / 2, hy, { colour: P.soft }); return; }
    // Thumb points to the north end, so the upright hand turns a quarter turn either way.
    hand(ctx, hx, hy - d.circ * GRIP.shift * size, size, d.circ > 0 ? Math.PI / 2 : -Math.PI / 2, { thumb: P.field, fingers: P.current }, STEEL);
    // Keep the label beyond the rod and arrow tip even on narrow two-column layouts.
    var tx = w < 500 ? w * 0.53 : Math.max(w * 0.48, hx + GRIP.half * size + 14);
    var fs = w < 340 ? 13 : 15;
    V.label(ctx, 'Fingers = current', tx, hy - 12, { size: fs, weight: 700, colour: P.current, align: 'left' });
    V.label(ctx, 'Thumb = north end', tx, hy + 12, { size: fs, weight: 700, colour: P.field, align: 'left' });
  }

  function magnets(ctx, w, h, s) {
    var k = Math.min(w / 5.2, h / 4.2), cx = w / 2, cy = h / 2, H = M.MAGNET_HALF, half = 0.3;
    function X(x) { return cx + x * k; }
    function Y(y) { return cy - y * k; }
    M.magnetLines(s.magnets).forEach(function (line, i) {
      if (line.length < 8) return;
      flowLine(ctx, line.map(function (p) { return [X(p[0]), Y(p[1])]; }), (s.angle / 360 + (i % 4) * 0.13) % 1, 1, 7, P.field);
    });
    M.MAGNETS[s.magnets].forEach(function (m) {
      [[m.left, -1], [m.right, 1]].forEach(function (e) {
        ctx.fillStyle = V.poleColour(e[0]);
        ctx.fillRect(X(m.x + (e[1] < 0 ? -H : 0)), Y(half), H * k, 2 * half * k);
        V.label(ctx, e[0], X(m.x + e[1] * H / 2), Y(0), { size: Math.round(k * 0.4), weight: 800, colour: '#fff', halo: false });
      });
      ctx.strokeStyle = P.ink;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(X(m.x - H), Y(half), 2 * H * k, 2 * half * k);
    });
    var force = M.magnetForce(s.magnets);
    if (!force) return;
    var way = force === 'attract' ? 1 : -1, y = Y(-half) + 20;
    shaft(ctx, X(-1.3 - 0.35 * way), y, X(-1.3 + 0.35 * way), y, P.ink, 4);
    shaft(ctx, X(1.3 + 0.35 * way), y, X(1.3 - 0.35 * way), y, P.ink, 4);
    [-1.3, 1.3].forEach(function (x) { V.label(ctx, way > 0 ? 'Pull' : 'Push', X(x), y + 20, { size: 15, weight: 700 }); });
    V.label(ctx, force === 'attract' ? 'Unlike poles attract' : 'Like poles repel', cx, h - 18, { size: 15, weight: 700 });
  }

  var scenes = { conductor: conductor, coil: coil, magnets: magnets };

  function mount(el, config) {
    var store = config.store, preset = config.preset; // { arrowsPerRing, arrowsPerLoop }
    var view = V.viewport(el, {
      draw: function (ctx, w, h) { var s = store.get(); scenes[s.scene](ctx, w, h, s, M.derive(s), preset); },
      still: function (box) { var s = store.get(); ECD.stills[s.scene](box, s); }
    });
    var off = store.subscribe(view.request);
    return { viewport: view, dispose: function () { off(); view.dispose(); } };
  }
  V.register('flux', mount);
})(typeof globalThis !== 'undefined' ? globalThis : this);
