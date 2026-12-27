/* SJG Student calculator - maths engine (ENG-EMT-001, 05.02).
 * Needs studio/vendor/complex.min.js (Complex.js 2.4.3, MIT) loaded first.
 *
 *   SJGMath.evaluate(text, {angle:'DEG'|'RAD', ans:{re,im}}) -> Complex, or throws a short Error
 *   SJGMath.format(z, {angle:'DEG'|'RAD', form:'rec'|'pol', eng:boolean}) -> display text
 *
 * Precedence, tightest first: brackets and functions, phasor (magnitude∠angle), powers
 * (right to left), implied multiplication, sign, × and ÷, + and −.
 * So 1/2π is 1/(2π), 10/j5 is −j2 and −2^2 is −4. Forms that students could read two
 * ways, such as 10∠30^2, are rejected with a prompt to add brackets.
 */
(function (root) {
  'use strict';

  var MAX_LENGTH = 256;
  var MAX_DEPTH = 40;
  var MAX_REPEATED_POWER = 1024;
  var DIGITS = 10;            // significant digits on the display only
  var DISPLAY_NOISE = 1e-12;  // relative size below which a component is shown as zero
  var REAL_NOISE = 1e-12;     // relative imaginary residue accepted where a real is needed
  var SNAP = 8 * Math.pow(2, -52);
  var DEG_PER_RAD = 180 / Math.PI;

  function fail(message) { throw new Error(message); }

  /* ---------- complex helpers ---------- */

  function complex(re, im) {
    var Complex = root.Complex || globalThis.Complex;
    if (typeof Complex !== 'function') fail('Complex.js is not loaded');
    return new Complex(re + 0, im + 0); // + 0 turns -0 into 0
  }

  // Applied after every operation, so an overflow cannot vanish in a later division.
  function finite(z) {
    if (!Number.isFinite(z.re) || !Number.isFinite(z.im)) fail('Result is too large or undefined');
    return complex(z.re, z.im);
  }

  function isZero(z) { return z.re === 0 && z.im === 0; }

  function divide(a, b) {
    if (isZero(b)) fail('Cannot divide by zero');
    return finite(a.div(b));
  }

  function toReal(z, what) {
    if (Math.abs(z.im) > REAL_NOISE * Math.abs(z.re)) fail(what + ' must be a real number');
    return z.re;
  }

  function power(base, exponent) {
    var n = exponent.re;
    var realExponent = exponent.im === 0;
    if (isZero(base)) {
      if (!realExponent || n === 0) fail('Zero to that power is undefined');
      if (n < 0) fail('Cannot divide by zero');
      return complex(0, 0);
    }
    if (realExponent && base.im === 0 && (base.re > 0 || Number.isInteger(n))) {
      return finite(complex(Math.pow(base.re, n), 0));
    }
    if (realExponent && Math.abs(n) === 0.5) {
      var root2 = finite(base.sqrt());
      return n > 0 ? root2 : divide(complex(1, 0), root2);
    }
    if (realExponent && Number.isInteger(n) && Math.abs(n) <= MAX_REPEATED_POWER) {
      var factor = n < 0 ? divide(complex(1, 0), base) : base;
      var result = complex(1, 0);
      for (var left = Math.abs(n); left > 0;) {
        if (left % 2 === 1) result = finite(result.mul(factor));
        left = Math.floor(left / 2);
        if (left > 0) factor = finite(factor.mul(factor));
      }
      return result;
    }
    return finite(base.pow(exponent)); // principal value
  }

  /* ---------- angles ---------- */

  // Pulls a value within rounding error of a multiple of 15 degrees onto it.
  function snapDegrees(d) {
    var nearest = Math.round(d / 15) * 15;
    return nearest !== 0 && Math.abs(nearest) < 1e8 &&
      Math.abs(d - nearest) <= SNAP * Math.abs(nearest) ? nearest : d;
  }

  function firstQuadrantSin(d) { // 0 <= d <= 90
    if (d === 30) return 0.5;
    if (d === 45) return Math.SQRT1_2;
    if (d === 60) return Math.sqrt(3) / 2;
    if (d === 90) return 1;
    return d > 45 ? Math.cos((90 - d) / DEG_PER_RAD) : Math.sin(d / DEG_PER_RAD);
  }

  function sinDegrees(d) {
    var sign = d < 0 ? -1 : 1;
    d = Math.abs(d) % 360;
    if (d >= 180) { d -= 180; sign = -sign; }
    return sign * firstQuadrantSin(d > 90 ? 180 - d : d);
  }

  function cosDegrees(d) {
    d = Math.abs(d) % 360;
    if (d > 180) d = 360 - d;
    if (d > 90) return -cosDegrees(180 - d);
    if (d === 60) return 0.5;
    if (d === 90) return 0;
    return d < 45 ? Math.cos(d / DEG_PER_RAD) : firstQuadrantSin(90 - d);
  }

  // Sine and cosine of an angle in the active unit, exact at the special angles.
  function sinCos(value, unit) {
    var degrees = snapDegrees(unit === 'DEG' ? value : value * DEG_PER_RAD);
    if (!Number.isFinite(degrees)) fail('Angle is too large');
    if (unit === 'DEG' || (degrees !== 0 && degrees % 15 === 0 && Math.abs(degrees) < 1e8)) {
      return { sin: sinDegrees(degrees), cos: cosDegrees(degrees) };
    }
    return { sin: Math.sin(value), cos: Math.cos(value) };
  }

  function fromRadians(radians, unit) {
    return unit === 'DEG' ? snapDegrees(radians * DEG_PER_RAD) : radians;
  }

  function applyFunction(name, z, unit) {
    if (name === 'sqrt') return finite(z.sqrt());
    if (name === 'abs') return finite(complex(Math.hypot(z.re, z.im), 0));
    var x = toReal(z, name + ' input');
    var pair;
    switch (name) {
      case 'sin': return complex(sinCos(x, unit).sin, 0);
      case 'cos': return complex(sinCos(x, unit).cos, 0);
      case 'tan':
        pair = sinCos(x, unit);
        if (pair.cos === 0) fail('tan is undefined at this angle');
        return finite(complex(pair.sin / pair.cos, 0));
      case 'atan': return complex(fromRadians(Math.atan(x), unit), 0);
      default: // asin, acos
        if (Math.abs(x) > 1 + 1e-12) fail(name + ' input must be from -1 to 1');
        x = Math.max(-1, Math.min(1, x));
        return complex(fromRadians(name === 'asin' ? Math.asin(x) : Math.acos(x), unit), 0);
    }
  }

  /* ---------- tokens ---------- */

  var SYMBOLS = {
    '\u2212': '-', '\u2013': '-', '\u2014': '-', '\u00d7': '*', '\u00b7': '*', '\u22c5': '*',
    '\u2219': '*', '\u00f7': '/', '\u2215': '/', '\u2044': '/', '[': '(', '{': '(', ']': ')',
    '}': ')', '\u2220': '<', '\u00ba': '\u00b0'
  };
  var SUPERSCRIPTS = '\u2070\u00b9\u00b2\u00b3\u2074\u2075\u2076\u2077\u2078\u2079';
  var NUMBER = /(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/y;
  var SUPERSCRIPT = /([\u207a\u207b]?)([\u2070\u00b9\u00b2\u00b3\u2074-\u2079]+)/y;
  var WORD = /asin|acos|atan|sin|cos|tan|sqrt|abs|ans|pi|rad|\u221a|\u03c0/iy;

  function matchAt(pattern, text, index) {
    pattern.lastIndex = index;
    return pattern.exec(text);
  }

  function tokenise(text) {
    var source = text.replace(/[\u2212\u2013\u2014\u00d7\u00b7\u22c5\u2219\u00f7\u2215\u2044[\]{}\u2220\u00ba]/g,
      function (symbol) { return SYMBOLS[symbol]; });
    var tokens = [];
    var i = 0;
    var match;
    while (i < source.length) {
      var c = source[i];
      if (/\s/.test(c)) { i += 1; continue; }
      if ((match = matchAt(NUMBER, source, i))) {
        i += match[0].length;
        if (/[eE.]/.test(source[i] || '')) fail('Check the number near "' + match[0] + source[i] + '"');
        var value = Number(match[0]);
        if (!Number.isFinite(value)) fail('Number is too large');
        tokens.push({ type: 'number', value: value });
      } else if ((match = matchAt(SUPERSCRIPT, source, i))) {
        i += match[0].length;
        var digits = match[2].replace(/./g, function (d) { return SUPERSCRIPTS.indexOf(d); });
        tokens.push({ type: '^' });
        tokens.push({ type: 'number', value: (match[1] === '\u207b' ? -1 : 1) * Number(digits) });
      } else if ((match = matchAt(WORD, source, i))) {
        i += match[0].length;
        var word = match[0].toLowerCase();
        if (word === '\u221a') word = 'sqrt';
        if (word === '\u03c0') word = 'pi';
        tokens.push(/^(?:pi|ans|rad)$/.test(word) ? { type: word } : { type: 'function', name: word });
      } else if (c === 'j' || c === 'J' || c === 'i') { // capital I means current, so it is not accepted
        tokens.push({ type: 'j' });
        i += 1;
      } else if ('+-*/^()<|\u00b0'.indexOf(c) !== -1) {
        tokens.push({ type: c });
        i += 1;
      } else {
        fail(c === ',' ? 'Use a point for decimals, without commas' : 'Cannot read "' + c + '"');
      }
    }
    tokens.push({ type: 'end' });
    return tokens;
  }

  /* ---------- parser ---------- */

  function parse(tokens, unit, ans) {
    var at = 0;
    var depth = 0;

    function next() { return tokens[at].type; }
    function take(type) {
      if (next() !== type) return false;
      at += 1;
      return true;
    }
    function nested(rule) {
      depth += 1;
      if (depth > MAX_DEPTH) fail('Too many nested parts');
      var value = rule();
      depth -= 1;
      return value;
    }
    function signs() { // any run of + and -, without recursion
      var sign = 1;
      for (;;) {
        if (take('-')) sign = -sign;
        else if (!take('+')) return sign;
      }
    }
    function negate(z) { return complex(-z.re, -z.im); }

    function sum() {
      var value = product();
      for (;;) {
        if (take('+')) value = finite(value.add(product()));
        else if (take('-')) value = finite(value.sub(product()));
        else return value;
      }
    }

    function product() {
      var value = signed();
      for (;;) {
        if (take('*')) value = finite(value.mul(signed()));
        else if (take('/')) value = divide(value, signed());
        else return value;
      }
    }

    function signed() {
      var sign = signs();
      var value = implied();
      return sign < 0 ? negate(value) : value;
    }

    function startsValue(type) {
      return /^(?:number|j|pi|ans|function|\()$/.test(type);
    }

    function implied() {
      var value = raised();
      while (startsValue(next())) {
        if (next() === 'number' && tokens[at - 1].type === 'number') fail('Missing operator between numbers');
        if (next() === 'j' && tokens[at - 1].type === 'number' && tokens[at + 1].type === 'number') {
          fail('Missing operator near j');
        }
        value = finite(value.mul(raised()));
      }
      return value;
    }

    function raised() {
      var value = phasor();
      return take('^') ? power(value, nested(exponent)) : value;
    }

    function exponent() {
      var sign = signs();
      var value = atom();
      if (next() === '<') fail('Add brackets around the phasor or power');
      if (take('^')) value = power(value, nested(exponent));
      return sign < 0 ? negate(value) : value;
    }

    function phasor() {
      var value = atom();
      if (!take('<')) return value;
      var magnitude = toReal(value, 'Magnitude');
      var sign = signs();
      var angle = sign * toReal(operand(true), 'Angle');
      var inRadians = take('rad');
      if (next() === '<') fail('Only one angle per phasor');
      if (next() === '^') fail('Add brackets around the phasor or power');
      var pair = sinCos(angle, inRadians ? 'RAD' : unit);
      return finite(complex(magnitude * pair.cos, magnitude * pair.sin));
    }

    // An operand written without brackets: 30, 2π, j5, 5j, π, ANS, (…) or a function.
    // A fraction of π is refused because sin π/4 and 5∠π/4 look like sin(π/4) and 5∠(π/4).
    function operand(isAngle) {
      var first = next();
      var value = atom();
      var usedPi = first === 'pi';
      if (first === 'number' && next() === 'pi') { value = finite(value.mul(atom())); usedPi = true; }
      else if (first === 'number' && next() === 'j' && tokens[at + 1].type !== 'number') value = finite(value.mul(atom()));
      else if (first === 'j' && next() === 'number') value = finite(value.mul(atom()));
      if (isAngle && usedPi && next() === '/') fail('Add brackets around the angle, e.g. (\u03c0/4)');
      return value;
    }

    function inverseMark() { // sin⁻¹, sin^-1 or sin^(-1)
      at += 1;
      var bracket = take('(');
      var sign = signs();
      var ok = next() === 'number' && sign * tokens[at].value === -1;
      at += 1;
      if (!ok || (bracket && !take(')'))) fail('Put the power after the brackets, e.g. sin(30)^2');
    }

    function callFunction(name) {
      if (next() === '^' && /^(?:sin|cos|tan)$/.test(name)) {
        inverseMark();
        name = 'a' + name;
      }
      if (next() === '(') return applyFunction(name, atom(), unit);
      var trig = name !== 'sqrt' && name !== 'abs';
      var sign = signs();
      var value = nested(function () { return operand(trig); });
      if (trig && (next() === '^' || next() === '(')) fail('Use brackets after ' + name);
      return applyFunction(name, sign < 0 ? negate(value) : value, unit);
    }

    function atom() {
      var token = tokens[at];
      var value;
      at += 1;
      switch (token.type) {
        case 'number': value = complex(token.value, 0); break;
        case 'pi': value = complex(Math.PI, 0); break;
        case 'j': value = complex(0, 1); break;
        case 'ans': value = complex(ans.re, ans.im); break;
        case 'function': value = callFunction(token.name); break;
        case '(':
          if (next() === ')') fail('Brackets are empty');
          value = nested(sum);
          if (!take(')')) fail(next() === 'end' ? 'Missing closing bracket' : 'Check the expression');
          break;
        case '|':
          value = applyFunction('abs', nested(sum), unit);
          if (!take('|')) fail('Missing closing |');
          break;
        case 'end': at -= 1; fail('Expression is incomplete'); break;
        case ')': fail('Unexpected closing bracket'); break;
        default: fail('Check the operators');
      }
      // A degree sign always means degrees, so it converts when RAD is active.
      if (take('\u00b0') && unit === 'RAD') value = finite(complex(value.re / DEG_PER_RAD, value.im / DEG_PER_RAD));
      return value;
    }

    var result = sum();
    if (next() === ')') fail('Unexpected closing bracket');
    if (next() !== 'end') fail('Check the expression');
    return result;
  }

  /* ---------- public interface ---------- */

  function angleUnit(options) {
    var unit = options.angle === undefined ? 'DEG' : options.angle;
    if (unit !== 'DEG' && unit !== 'RAD') fail('Angle mode must be DEG or RAD');
    return unit;
  }

  function checkValue(z, what) {
    if (!z || !Number.isFinite(z.re) || !Number.isFinite(z.im)) fail(what + ' is not a valid number');
    return z;
  }

  function evaluate(text, options) {
    options = options || {};
    if (typeof text !== 'string' || !text.trim()) fail('Enter an expression');
    if (text.length > MAX_LENGTH) fail('Expression is too long');
    var ans = checkValue(options.ans || { re: 0, im: 0 }, 'ANS');
    return finite(parse(tokenise(text), angleUnit(options), ans));
  }

  var PREFIXES = { '-12': 'p', '-9': 'n', '-6': '\u00b5', '-3': 'm', '0': '', '3': 'k', '6': 'M', '9': 'G', '12': 'T' };

  function formatMagnitude(x, eng) { // x >= 0
    if (x === 0) return '0';
    var parts = x.toExponential(DIGITS - 1).split('e'); // rounds first, so 999.99… carries to 1 k
    var exponent = Number(parts[1]);
    if (eng) {
      var step = Math.floor(exponent / 3) * 3;
      if (PREFIXES[step] !== undefined) {
        var scaled = String(Number(parts[0] + 'e' + (exponent - step)));
        return PREFIXES[step] ? scaled + ' ' + PREFIXES[step] : scaled;
      }
    } else if (exponent >= -4 && exponent < DIGITS) {
      return String(Number(parts[0] + 'e' + exponent));
    }
    return Number(parts[0]) + 'E' + exponent;
  }

  function formatSigned(x, eng) {
    return (x < 0 ? '-' : '') + formatMagnitude(Math.abs(x), eng);
  }

  function format(z, options) {
    options = options || {};
    checkValue(z, 'Result');
    var unit = angleUnit(options);
    var form = options.form === undefined ? 'rec' : options.form;
    if (form !== 'rec' && form !== 'pol') fail('Form must be rec or pol');
    var eng = options.eng === true;
    var noise = DISPLAY_NOISE * Math.max(Math.abs(z.re), Math.abs(z.im));
    var re = Math.abs(z.re) <= noise ? 0 : z.re;
    var im = Math.abs(z.im) <= noise ? 0 : z.im;

    if (form === 'pol') {
      var size = Math.hypot(re, im);
      if (!Number.isFinite(size)) fail('Result is too large');
      var angle = formatSigned(fromRadians(Math.atan2(im, re), unit), false);
      return formatMagnitude(size, eng) + '\u2220' + angle + (unit === 'DEG' ? '\u00b0' : ' rad');
    }
    if (im === 0) return formatSigned(re, eng);
    var reactive = 'j' + formatMagnitude(Math.abs(im), eng);
    if (re === 0) return (im < 0 ? '-' : '') + reactive;
    return formatSigned(re, eng) + (im < 0 ? ' - ' : ' + ') + reactive;
  }

  root.SJGMath = Object.freeze({ evaluate: evaluate, format: format });
})(typeof window !== 'undefined' ? window : globalThis);
