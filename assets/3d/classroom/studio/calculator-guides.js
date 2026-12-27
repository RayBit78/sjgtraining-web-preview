/* ENG-EMT-001 · Studio v1.35 · studio/calculator-guides.js
   Guided study sums for the student calculator. Pure data and functions, no DOM.
   Registers window.SJGGuides: four groups of {id, title, tools}.
   Each tool is {id, title, formula, note, fields, solve(values)}.
   solve takes values in the units shown on the fields and returns [{label, value, unit}]
   with unrounded numbers, or throws an Error with a plain message.
   Sign rule everywhere: + means inductive or lagging, - means capacitive or leading. */
(function (root) {
  'use strict';

  var course = root.ECD && root.ECD.course;
  var AU = (course && course.countries && course.countries.AU) || {};
  var HZ = AU.hertz || 50;
  var LINE = AU.lineVolts || 400, PHASE = AU.phaseVolts || 230;
  var SITE_LINE = AU.siteLineVolts || 415, SITE_PHASE = AU.sitePhaseVolts || 240;

  var ROOT2 = Math.sqrt(2), ROOT3 = Math.sqrt(3), TWO_PI = 2 * Math.PI, DEG = 180 / Math.PI;
  var NOISE = 4 * Number.EPSILON; // rounding noise only, so real differences are kept
  var SUPPLY = ' Defaults use the ' + PHASE + '/' + LINE + ' V nominal supply. Enter ' + SITE_PHASE + ' or ' + SITE_LINE + ' V for a site or nameplate sum.';
  var SIGN = ' Phase angle: + means current lags (inductive), − means current leads (capacitive).';

  /* ---------- field builders. rule is used for checking only ---------- */
  function field(id, label, unit, value, rule) { return { id: id, label: label, unit: unit, value: value, rule: rule || 'positive' }; }
  function pick(id, label, value, choices) {
    return { id: id, label: label, unit: '', value: value, choices: choices.map(function (c) { return { value: c[0], label: c[1] }; }) };
  }
  function hertz() { return field('f', 'Supply frequency', 'Hz', HZ); }
  function poles() { return field('poles', 'Number of poles', 'poles', 4, 'poles'); }
  function factor(id, label, value) { return field(id, label, '', value, 'factor'); }
  function side() { return pick('type', 'Power factor type', 'lag', [['lag', 'Lagging (inductive)'], ['lead', 'Leading (capacitive)']]); }
  function out(label, value, unit) { return { label: label, value: value === 0 ? 0 : value, unit: unit || '' }; }

  var RULES = {
    positive: [function (n) { return n > 0; }, 'must be more than 0.'],
    zeroUp: [function (n) { return n >= 0; }, 'must be 0 or more.'],
    factor: [function (n) { return n > 0 && n <= 1; }, 'must be more than 0 and no more than 1.'],
    factorZero: [function (n) { return n >= 0 && n <= 1; }, 'must be from 0 to 1.'],
    efficiency: [function (n) { return n > 0 && n <= 100; }, 'must be more than 0% and no more than 100%.'],
    slip: [function (n) { return n >= 0 && n <= 100; }, 'must be from 0% to 100%.'],
    poles: [function (n) { return n >= 2 && n % 2 === 0; }, 'must be an even whole number, 2 or more.']
  };

  function read(f, values) {
    var raw = values ? values[f.id] : undefined;
    if (f.choices) {
      if (!f.choices.some(function (c) { return c.value === raw; })) throw new Error('Choose an option for ' + f.label + '.');
      return raw;
    }
    if (typeof raw === 'string') raw = raw.trim() === '' ? NaN : Number(raw);
    if (typeof raw !== 'number' || !isFinite(raw)) throw new Error('Enter a number for ' + f.label + '.');
    if (!RULES[f.rule][0](raw)) throw new Error(f.label + ' ' + RULES[f.rule][1]);
    return raw;
  }

  function tool(id, title, formula, note, fields, sum) {
    return {
      id: id, title: title, formula: formula, note: note,
      fields: fields.map(function (f) {
        var shown = { id: f.id, label: f.label, unit: f.unit, value: f.value };
        if (f.choices) shown.choices = f.choices;
        return shown;
      }),
      solve: function (values) {
        var v = {};
        fields.forEach(function (f) { v[f.id] = read(f, values); });
        var results = sum(v);
        results.forEach(function (r) {
          if (typeof r.value !== 'number' || !isFinite(r.value)) throw new Error('These values are too large or too small to work out. Check the units.');
        });
        return results;
      }
    };
  }

  /* ---------- shared sums ---------- */
  function sine(peak) {
    return [
      out('Peak voltage Vm', peak, 'V'),
      out('Peak-to-peak voltage', 2 * peak, 'V'),
      out('RMS voltage', peak / ROOT2, 'V'),
      out('Rectified average', 2 * peak / Math.PI, 'V'),
      out('Average over a full cycle', 0, 'V')
    ];
  }
  function inductive(f, mH) { return TWO_PI * f * mH / 1e3; }
  function capacitive(f, uF) { return 1e6 / (TWO_PI * f * uF); }

  function series(R, XL, XC) {
    var X = XL - XC;
    if (Math.abs(X) <= NOISE * Math.max(XL, XC)) X = 0;
    if (R === 0 && X === 0) throw new Error('The total impedance is 0 Ω, so there is no phase angle. Enter some resistance.');
    return [
      out('Impedance Z', Math.hypot(R, X), 'Ω'),
      out('Phase angle φ', Math.atan2(X, R) * DEG, '°'),
      out('Net reactance XL − XC', X, 'Ω')
    ];
  }
  // Leave a branch out by passing Infinity ohms.
  function parallel(R, XL, XC) {
    var bl = 1 / XL, bc = 1 / XC, B = bl - bc;
    if (Math.abs(B) <= NOISE * Math.max(bl, bc)) B = 0;
    return [
      out('Impedance Z', 1 / Math.hypot(1 / R, B), 'Ω'),
      out('Phase angle φ', Math.atan2(B, 1 / R) * DEG, '°')
    ];
  }

  // P in kW, Q in kvar with its sign already set.
  function triangle(P, Q) {
    var S = Math.hypot(P, Q);
    if (!(S > 0)) throw new Error('Real power and reactive power cannot both be 0.');
    return [
      out('Real power P', P, 'kW'),
      out('Reactive power Q (+ lagging, − leading)', Q, 'kvar'),
      out('Apparent power S', S, 'kVA'),
      out('Power factor', P / S, ''),
      out('Phase angle φ (+ lagging, − leading)', Math.atan2(Q, P) * DEG, '°')
    ];
  }
  function sign(type) { return type === 'lead' ? -1 : 1; }
  function rise(pf) { return Math.sqrt((1 - pf) * (1 + pf)); } // sin of the angle whose cos is pf
  function fromS(S, pf, type) { return triangle(S * pf, sign(type) * S * rise(pf)); }

  function correction(v) {
    if (v.pf2 <= v.pf1) throw new Error('Target power factor must be higher than the present power factor.');
    var q1 = v.P * rise(v.pf1) / v.pf1, q2 = v.P * rise(v.pf2) / v.pf2;
    return { q1: q1, q2: q2, qc: q1 - q2 };
  }
  // One capacitor: kvar across it, its own voltage and the frequency.
  function microfarads(kvar, volts, f) { return kvar * 1e9 / (TWO_PI * f * volts * volts); }

  function sync(v) { return 120 * v.f / v.poles; }

  /* ---------- AC & Reactance ---------- */
  var SINE = 'For a pure sine wave with no DC part. Rectified average is the half-cycle, or full-wave rectified, average. Over a full signed cycle the average is 0 because the halves cancel. The lessons round 2 ÷ π to 0.637, so the last digit can differ.';
  var ac = [
    tool('sine-from-peak', 'Peak to RMS and average', 'Vrms = Vm ÷ √2   Vav = 2 × Vm ÷ π', SINE,
      [field('peak', 'Peak voltage Vm', 'V', PHASE * ROOT2)],
      function (v) { return sine(v.peak); }),
    tool('sine-from-rms', 'RMS to peak and average', 'Vm = √2 × Vrms   Vav = 2 × Vm ÷ π', SINE + SUPPLY,
      [field('rms', 'RMS voltage', 'V', PHASE)],
      function (v) { return sine(v.rms * ROOT2); }),
    tool('sine-from-average', 'Rectified average to peak and RMS', 'Vm = π × Vav ÷ 2   Vrms = Vm ÷ √2', SINE,
      [field('average', 'Rectified average voltage', 'V', PHASE * ROOT2 * 2 / Math.PI)],
      function (v) { return sine(v.average * Math.PI / 2); }),
    tool('period-from-frequency', 'Frequency to period', 'T = 1 ÷ f', 'The period is the time for one full cycle.',
      [field('f', 'Frequency', 'Hz', HZ)],
      function (v) { return [out('Period T', 1e3 / v.f, 'ms')]; }),
    tool('frequency-from-period', 'Period to frequency', 'f = 1 ÷ T', 'Enter the time for one full cycle in milliseconds.',
      [field('T', 'Period', 'ms', 1e3 / HZ)],
      function (v) { return [out('Frequency f', 1e3 / v.T, 'Hz')]; }),
    tool('inductive-reactance', 'Inductive reactance XL', 'XL = 2π × f × L', 'Ideal inductor with no winding resistance.',
      [hertz(), field('L', 'Inductance', 'mH', 250)],
      function (v) { return [out('Inductive reactance XL', inductive(v.f, v.L), 'Ω')]; }),
    tool('capacitive-reactance', 'Capacitive reactance XC', 'XC = 1 ÷ (2π × f × C)', 'Ideal capacitor with no losses.',
      [hertz(), field('C', 'Capacitance', 'µF', 40)],
      function (v) { return [out('Capacitive reactance XC', capacitive(v.f, v.C), 'Ω')]; }),
    tool('series-from-ohms', 'Series R-L-C from ohms', 'Z = √(R² + (XL − XC)²)   φ = tan⁻¹((XL − XC) ÷ R)', 'Enter 0 for any part that is not in the series circuit.' + SIGN,
      [field('R', 'Resistance R', 'Ω', 24, 'zeroUp'), field('XL', 'Inductive reactance XL', 'Ω', 18, 'zeroUp'), field('XC', 'Capacitive reactance XC', 'Ω', 50, 'zeroUp')],
      function (v) { return series(v.R, v.XL, v.XC); }),
    tool('series-from-parts', 'Series R-L-C from L and C', 'Z = √(R² + (XL − XC)²)   XL = 2πfL   XC = 1 ÷ (2πfC)', 'All three parts are in series and ideal.' + SIGN,
      [field('R', 'Resistance R', 'Ω', 4, 'zeroUp'), field('L', 'Inductance L', 'mH', 100), field('C', 'Capacitance C', 'µF', 100), hertz()],
      function (v) {
        var XL = inductive(v.f, v.L), XC = capacitive(v.f, v.C);
        return series(v.R, XL, XC).concat([out('Inductive reactance XL', XL, 'Ω'), out('Capacitive reactance XC', XC, 'Ω')]);
      }),
    tool('parallel-rlc-from-ohms', 'Parallel R-L-C from ohms', 'Z = 1 ÷ √((1 ÷ R)² + (1 ÷ XL − 1 ÷ XC)²)', 'R, L and C are three separate branches across the same supply.' + SIGN,
      [field('R', 'Resistance R', 'Ω', 40), field('XL', 'Inductive reactance XL', 'Ω', 30), field('XC', 'Capacitive reactance XC', 'Ω', 60)],
      function (v) { return parallel(v.R, v.XL, v.XC); }),
    tool('parallel-rlc-from-parts', 'Parallel R-L-C from L and C', 'Z = 1 ÷ √((1 ÷ R)² + (1 ÷ XL − 1 ÷ XC)²)   XL = 2πfL   XC = 1 ÷ (2πfC)', 'R, L and C are three separate ideal branches across the same supply.' + SIGN,
      [field('R', 'Resistance R', 'Ω', 40), field('L', 'Inductance L', 'mH', 100), field('C', 'Capacitance C', 'µF', 50), hertz()],
      function (v) {
        var XL = inductive(v.f, v.L), XC = capacitive(v.f, v.C);
        return parallel(v.R, XL, XC).concat([out('Inductive reactance XL', XL, 'Ω'), out('Capacitive reactance XC', XC, 'Ω')]);
      }),
    tool('parallel-rl', 'Parallel R-L', 'Z = R × XL ÷ √(R² + XL²)', 'Two separate branches with no capacitor.' + SIGN,
      [field('R', 'Resistance R', 'Ω', 40), field('XL', 'Inductive reactance XL', 'Ω', 30)],
      function (v) { return parallel(v.R, v.XL, Infinity); }),
    tool('parallel-rc', 'Parallel R-C', 'Z = R × XC ÷ √(R² + XC²)', 'Two separate branches with no inductor.' + SIGN,
      [field('R', 'Resistance R', 'Ω', 50), field('XC', 'Capacitive reactance XC', 'Ω', 40)],
      function (v) { return parallel(v.R, Infinity, v.XC); }),
    tool('resonance', 'Resonant frequency', 'fr = 1 ÷ (2π × √(L × C))', 'At this frequency XL equals XC. Ideal L and C, in series or in separate parallel branches.',
      [field('L', 'Inductance L', 'mH', 100), field('C', 'Capacitance C', 'µF', 100)],
      function (v) {
        var fr = 1 / (TWO_PI * Math.sqrt(v.L / 1e3) * Math.sqrt(v.C / 1e6));
        return [out('Resonant frequency fr', fr, 'Hz'), out('XL and XC at resonance', inductive(fr, v.L), 'Ω')];
      })
  ];

  /* ---------- Power & PFC ---------- */
  var POWER = 'Sine wave voltage and current. Lagging loads such as motors take reactive power (+Q). Leading loads such as capacitors supply it (−Q).';
  var power = [
    tool('power-from-p-pf', 'Power triangle from P and PF', 'S = P ÷ PF   Q = √(S² − P²)', POWER,
      [field('P', 'Real power P', 'kW', 2.4), factor('pf', 'Power factor', 0.6), side()],
      function (v) { return triangle(v.P, sign(v.type) * v.P * rise(v.pf) / v.pf); }),
    tool('power-from-s-pf', 'Power triangle from S and PF', 'P = S × PF   Q = √(S² − P²)', POWER,
      [field('S', 'Apparent power S', 'kVA', 4), field('pf', 'Power factor', '', 0.6, 'factorZero'), side()],
      function (v) { return fromS(v.S, v.pf, v.type); }),
    tool('power-from-p-q', 'Power triangle from P and Q', 'S = √(P² + Q²)   PF = P ÷ S', POWER + ' Enter Q without a sign and choose the type.',
      [field('P', 'Real power P', 'kW', 2.4, 'zeroUp'), field('Q', 'Reactive power Q', 'kvar', 3.2, 'zeroUp'), side()],
      function (v) { return triangle(v.P, sign(v.type) * v.Q); }),
    tool('power-from-p-s', 'Power triangle from P and S', 'PF = P ÷ S   Q = √(S² − P²)', POWER,
      [field('P', 'Real power P', 'kW', 2.4, 'zeroUp'), field('S', 'Apparent power S', 'kVA', 4), side()],
      function (v) {
        if (v.P > v.S) throw new Error('Real power P cannot be more than apparent power S.');
        return fromS(v.S, v.P / v.S, v.type);
      }),
    tool('power-single-phase', 'Single-phase power from V, I and PF', 'S = V × I   P = V × I × PF', POWER + SUPPLY,
      [field('V', 'Supply voltage', 'V', PHASE), field('I', 'Current', 'A', 10), field('pf', 'Power factor', '', 0.8, 'factorZero'), side()],
      function (v) { return fromS(v.V * v.I / 1e3, v.pf, v.type); }),
    tool('pfc-single-phase', 'Single-phase PFC capacitor', 'Qc = P × (tan φ1 − tan φ2)   C = Qc ÷ (2π × f × V²)', 'Lagging load with steady real power. The target stays lagging or reaches unity. The capacitor is across the supply. Qc is in var in the formula for C.' + SUPPLY,
      [field('P', 'Real power P', 'kW', 2.4), factor('pf1', 'Present power factor PF1 (lagging)', 0.6), factor('pf2', 'Target power factor PF2 (lagging)', 0.95), field('V', 'Supply voltage', 'V', PHASE), hertz()],
      function (v) {
        var q = correction(v);
        return [
          out('Capacitor reactive power Qc', q.qc, 'kvar'),
          out('Capacitance C', microfarads(q.qc, v.V, v.f), 'µF'),
          out('Reactive power before Q1', q.q1, 'kvar'),
          out('Reactive power after Q2', q.q2, 'kvar'),
          out('Supply current before', v.P * 1e3 / (v.V * v.pf1), 'A'),
          out('Supply current after', v.P * 1e3 / (v.V * v.pf2), 'A')
        ];
      }),
    tool('pfc-three-phase', 'Three-phase PFC capacitor bank', 'Qc = P × (tan φ1 − tan φ2)   C per phase = (Qc ÷ 3) ÷ (2π × f × Vc²)', 'Balanced lagging load with three equal capacitors. Vc is the voltage across one capacitor: line voltage in delta, line voltage ÷ √3 in star. The same kvar needs three times the µF per phase in star. Qc is in var in the formula for C.' + SUPPLY,
      [field('P', 'Total real power P', 'kW', 30), factor('pf1', 'Present power factor PF1 (lagging)', 0.75), factor('pf2', 'Target power factor PF2 (lagging)', 0.95), field('VL', 'Line voltage', 'V', LINE), hertz(),
        pick('connection', 'Capacitor connection', 'delta', [['delta', 'Delta'], ['star', 'Star']])],
      function (v) {
        var q = correction(v), volts = v.connection === 'star' ? v.VL / ROOT3 : v.VL;
        return [
          out('Total capacitor reactive power Qc', q.qc, 'kvar'),
          out('Reactive power per phase', q.qc / 3, 'kvar'),
          out('Capacitance per phase', microfarads(q.qc / 3, volts, v.f), 'µF'),
          out('Voltage across each capacitor', volts, 'V'),
          out('Reactive power before Q1', q.q1, 'kvar'),
          out('Reactive power after Q2', q.q2, 'kvar'),
          out('Line current before', v.P * 1e3 / (ROOT3 * v.VL * v.pf1), 'A'),
          out('Line current after', v.P * 1e3 / (ROOT3 * v.VL * v.pf2), 'A')
        ];
      })
  ];

  /* ---------- 3-Phase & Fault Loop ---------- */
  var BALANCED = 'Balanced three-phase load.';
  var three = [
    tool('star-line-to-phase', 'Star: line to phase', 'Vph = VL ÷ √3   Iph = IL', BALANCED + SUPPLY,
      [field('VL', 'Line voltage VL', 'V', LINE), field('IL', 'Line current IL', 'A', 10)],
      function (v) { return [out('Phase voltage Vph', v.VL / ROOT3, 'V'), out('Phase current Iph', v.IL, 'A')]; }),
    tool('star-phase-to-line', 'Star: phase to line', 'VL = √3 × Vph   IL = Iph', BALANCED + ' Nominal 230/400 V figures are rounded, so 230 × √3 gives about 398 V.',
      [field('Vph', 'Phase voltage Vph', 'V', PHASE), field('Iph', 'Phase current Iph', 'A', 10)],
      function (v) { return [out('Line voltage VL', v.Vph * ROOT3, 'V'), out('Line current IL', v.Iph, 'A')]; }),
    tool('delta-line-to-phase', 'Delta: line to phase', 'Vph = VL   Iph = IL ÷ √3', BALANCED + SUPPLY,
      [field('VL', 'Line voltage VL', 'V', LINE), field('IL', 'Line current IL', 'A', 30)],
      function (v) { return [out('Phase voltage Vph', v.VL, 'V'), out('Phase current Iph', v.IL / ROOT3, 'A')]; }),
    tool('delta-phase-to-line', 'Delta: phase to line', 'VL = Vph   IL = √3 × Iph', BALANCED + ' Phase voltage in delta is the voltage across one winding, which is the full line voltage.',
      [field('Vph', 'Phase voltage Vph', 'V', LINE), field('Iph', 'Phase current Iph', 'A', 10)],
      function (v) { return [out('Line voltage VL', v.Vph, 'V'), out('Line current IL', v.Iph * ROOT3, 'A')]; }),
    tool('three-phase-power', 'Three-phase power', 'S = √3 × VL × IL   P = S × PF', BALANCED + ' Uses line values, so it works for star and delta.' + SUPPLY,
      [field('VL', 'Line voltage VL', 'V', LINE), field('IL', 'Line current IL', 'A', 20), field('pf', 'Power factor', '', 0.8, 'factorZero'), side()],
      function (v) { return fromS(ROOT3 * v.VL * v.IL / 1e3, v.pf, v.type); }),
    tool('open-delta', 'Open delta capacity', 'Open delta S = √3 × S of one unit   Closed delta S = 3 × S of one unit', 'Two of three identical single-phase transformers feeding a balanced load. Open delta gives about 57.7% of the closed delta capacity, not 66.7%.',
      [field('S', 'Rating of each transformer', 'kVA', 100)],
      function (v) {
        return [
          out('Open delta capacity', ROOT3 * v.S, 'kVA'),
          out('Closed delta capacity', 3 * v.S, 'kVA'),
          out('Open delta share of closed delta', 100 / ROOT3, '%'),
          out('Share of the two units’ combined rating', 50 * ROOT3, '%')
        ];
      }),
    tool('fault-loop', 'Fault loop current', 'If = V0 ÷ Zs', 'V0 is the voltage to earth and Zs is the total loop impedance. This gives prospective current only. It does not show whether a protective device will operate in time.' + SUPPLY,
      [field('V0', 'Voltage to earth V0', 'V', PHASE), field('Zs', 'Fault loop impedance Zs', 'Ω', 0.8)],
      function (v) { return [out('Prospective fault current If', v.V0 / v.Zs, 'A')]; })
  ];

  /* ---------- Motors ---------- */
  var motors = [
    tool('synchronous-speed', 'Synchronous speed', 'ns = 120 × f ÷ p', 'p is the number of poles, not pole pairs.',
      [hertz(), poles()],
      function (v) { return [out('Synchronous speed ns', sync(v), 'rpm')]; }),
    tool('slip-from-speed', 'Slip and rotor frequency from speed', 's = (ns − n) ÷ ns × 100   fr = s ÷ 100 × f', 'Induction motor running as a motor, from standstill up to synchronous speed. Course default: 1455 rpm, 3% slip, 1.5 Hz.',
      [hertz(), poles(), field('n', 'Rotor speed n', 'rpm', 1455, 'zeroUp')],
      function (v) {
        var ns = sync(v), gap = ns - v.n;
        if (gap < 0) throw new Error('Rotor speed must not be above the synchronous speed of ' + Number(ns.toPrecision(6)) + ' rpm.');
        return [out('Slip', gap / ns * 100, '%'), out('Slip speed', gap, 'rpm'), out('Rotor frequency', gap * v.f / ns, 'Hz'), out('Synchronous speed ns', ns, 'rpm')];
      }),
    tool('speed-from-slip', 'Rotor speed and frequency from slip', 'n = ns × (1 − s ÷ 100)   fr = s ÷ 100 × f', 'Slip is 100% at standstill and falls as the motor runs up. Course default: 3% slip, 1455 rpm, 1.5 Hz.',
      [hertz(), poles(), field('s', 'Slip', '%', 3, 'slip')],
      function (v) {
        var ns = sync(v);
        return [out('Rotor speed n', ns * (100 - v.s) / 100, 'rpm'), out('Slip speed', ns * v.s / 100, 'rpm'), out('Rotor frequency', v.f * v.s / 100, 'Hz'), out('Synchronous speed ns', ns, 'rpm')];
      }),
    tool('star-delta-start', 'Star-delta starting', 'Star line current = DOL line current ÷ 3   Star torque = DOL torque ÷ 3', 'Compares the star start with a direct-on-line (DOL) start of the same delta motor at the same supply. This is the ideal one third rule. Real starting torque is often lower, about 25% of DOL. The default torque is an example only.',
      [field('I', 'DOL starting line current', 'A', 120), field('T', 'DOL starting torque', 'N·m', 90)],
      function (v) {
        return [out('Star starting line current', v.I / 3, 'A'), out('Star starting torque', v.T / 3, 'N·m'), out('Share of DOL current and torque', 100 / 3, '%')];
      }),
    tool('motor-flc-three-phase', 'Three-phase motor full-load current', 'I = P ÷ (√3 × VL × PF × η)', 'P is shaft output power in watts in the formula, and η is efficiency as a decimal. Use the current on the nameplate when you have it.' + SUPPLY,
      [field('P', 'Rated output power', 'kW', 11), field('VL', 'Line voltage', 'V', LINE), factor('pf', 'Full-load power factor', 0.85), field('eff', 'Efficiency η', '%', 88, 'efficiency')],
      function (v) {
        var input = v.P * 100 / v.eff;
        return [out('Full-load line current', input * 1e3 / (ROOT3 * v.VL * v.pf), 'A'), out('Electrical input power', input, 'kW')];
      }),
    tool('motor-flc-single-phase', 'Single-phase motor full-load current', 'I = P ÷ (V × PF × η)', 'P is shaft output power in watts in the formula, and η is efficiency as a decimal. The motor figures are examples only. Use the current on the nameplate when you have it.' + SUPPLY,
      [field('P', 'Rated output power', 'kW', 0.75), field('V', 'Supply voltage', 'V', PHASE), factor('pf', 'Full-load power factor', 0.8), field('eff', 'Efficiency η', '%', 75, 'efficiency')],
      function (v) {
        var input = v.P * 100 / v.eff;
        return [out('Full-load current', input * 1e3 / (v.V * v.pf), 'A'), out('Electrical input power', input, 'kW')];
      }),
    tool('motor-efficiency', 'Efficiency from input and output power', 'η = Pout ÷ Pin × 100', 'Output is shaft power. Input is real electrical power, not kVA.',
      [field('Pout', 'Shaft output power', 'kW', 7.5, 'zeroUp'), field('Pin', 'Electrical input power', 'kW', 8.5)],
      function (v) { return efficiency(v.Pout, v.Pin); }),
    tool('motor-efficiency-measured', 'Three-phase efficiency from V, I and PF', 'Pin = √3 × VL × IL × PF   η = Pout ÷ Pin × 100', 'Balanced three-phase motor. Use the actual shaft output at the time of the readings, which may be below the nameplate rating.' + SUPPLY,
      [field('Pout', 'Shaft output power', 'kW', 7.5, 'zeroUp'), field('VL', 'Line voltage', 'V', LINE), field('IL', 'Line current', 'A', 20), factor('pf', 'Power factor', 0.86)],
      function (v) {
        var input = ROOT3 * v.VL * v.IL * v.pf / 1e3;
        return efficiency(v.Pout, input).concat([out('Electrical input power', input, 'kW')]);
      })
  ];
  function efficiency(output, input) {
    if (output > input) throw new Error('Output power cannot be more than the input power. Check the readings.');
    return [out('Efficiency η', output / input * 100, '%'), out('Losses', input - output, 'kW')];
  }

  root.SJGGuides = [
    { id: 'ac', title: 'AC & Reactance', tools: ac },
    { id: 'power', title: 'Power & PFC', tools: power },
    { id: 'three', title: '3-Phase & Fault Loop', tools: three },
    { id: 'motors', title: 'Motors', tools: motors }
  ];
})(typeof window !== 'undefined' ? window : globalThis);
