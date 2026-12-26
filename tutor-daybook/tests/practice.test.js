/* Run with: node tutor-daybook/tests/practice.test.js
 * Works each answer out again from the words of the question, by a separate route. */
'use strict';
const assert = require('assert');
const P = require('../practice.js');
const C = require('../content.js');

const n = (t) => Number(String(t).replace(/−/g, '-'));
const calc = (t) => {
  const js = t.replace(/−/g, '-').replace(/×/g, '*').replace(/÷/g, '/');
  assert(/^[\d\s.+\-*/()]+$/.test(js), 'not plain arithmetic: ' + t);
  return eval(js.replace(/--/g, '- -')); // digits and operators only
};
const near = (a, b) => Math.abs(a - b) < 1e-9;
const mixed = (t) => { // "1 3/4" -> 1.75
  const m = /^(?:(\d+) )?(\d+)\/(\d+)$/.exec(t);
  return m ? Number(m[1] || 0) + m[2] / m[3] : Number(t);
};
// Works out an algebra expression in x (and y) at a given value.
const at = (t, x, y) => {
  let js = t.replace(/−/g, '-').replace(/²/g, '**2').replace(/(\d)([xy(])/g, '$1*$2').replace(/\)\(/g, ')*(').replace(/x\*\*2/g, '(x**2)');
  assert(/^[\dxy\s.+\-*/()]+$/.test(js), 'not plain algebra: ' + t);
  return new Function('x', 'y', `return ${js}`)(x, y);
};
const mins = (t) => { const [, h, m, ap] = /(\d+):(\d\d) (am|pm)/.exec(t); return (h % 12) * 60 + +m + (ap === 'pm' ? 720 : 0); };
const nums = (t) => (t.match(/\d+(\.\d+)?/g) || []).map(Number);

const checks = {
  cnt: ({ q, a }) => { const v = nums(q); return n(a) === (/after/.test(q) ? v[0] + 1 : /before/.test(q) ? v[0] - 1 : (v[0] + v[1]) / 2); },
  sk: ({ q, a }) => { const v = nums(q); return n(a) === v[2] + (v[1] - v[0]) && v[2] - v[1] === v[1] - v[0]; },
  sa: ({ q, a }) => { const [x, y] = nums(q); return n(a) === (/now/.test(q) ? x + y : x - y) && n(a) >= 0; },
  pv: ({ q, a }) => { if (/more/.test(q)) return n(a) === nums(q)[1] + 10; if (/\+/.test(q)) return n(a) === calc(q.split('=')[0]); const [d, w] = nums(q); return String(w).split('').some((c, i) => +c === d && d * 10 ** (2 - i) === n(a)); },
  hq: ({ q, a }) => { const v = nums(q); return n(a) === (v[0] / v[1]) * v[2]; },
  ck: ({ t, a }) => { const [h, m] = a.split(':').map(Number); const v = nums(t); return h >= 1 && h <= 12 && (v[0] % 12) * 5 === m; },
  mc: ({ q, a }) => { const v = nums(q); return near(n(a), /altogether/.test(q) ? v[0] + v[1] : v[1] - v[0]) && n(a) > 0; },
  sb: ({ q, a }) => { const v = nums(q); return n(a) === (/altogether/.test(q) ? v[0] + v[1] : /sold/.test(q) ? v[0] - v[1] : /packs/.test(q) ? v[0] * v[1] : v[1] / v[0]) && Number.isInteger(n(a)); },
  ef: ({ q, a }) => { const [l, r] = q.replace('?', a).split('=').map((s) => s.trim().split('/').map(Number)); return near(l[0] / l[1], r[0] / r[1]); },
  ap: ({ q, a }) => { const [l, w] = nums(q); return n(a) === (/area/.test(q) ? l * w : 2 * l + 2 * w); },
  sc: ({ q, a }) => { const v = nums(q); return n(a) === (/fills/.test(q) ? v[0] * v[1] + v[2] : /sells/.test(q) ? v[0] * v[1] - v[2] : v[0] / 2 - 1) && Number.isInteger(n(a)) && n(a) > 0; },
  dr: ({ q, a }) => { const [x, y] = nums(q), v = nums(a); return v[0] * y + (v[1] || 0) === x && (v[1] || 0) < y; },
  fa: ({ q, a }) => { const [l, r] = q.replace(' = ?', '').split(/ [+−] /).map(mixed); return near(mixed(a), /\+/.test(q) ? l + r : l - r) && mixed(a) >= 0; },
  pc: ({ q, a }) => { const v = nums(q); return near(n(a), (v[0] / 100) * v[1]); },
  ra: ({ q, a }) => { const [t, x, y] = nums(q); return near(n(a), (t / (x + y)) * y); },
  me: ({ q, a }) => { const v = nums(q); return near(n(a), v.reduce((s, x) => s + x, 0) / v.length) && Math.min(...v) > 0; },
  sf: ({ q, a }) => { const v = nums(q); return near(n(a), /fish/.test(q) ? (v[1] / v[0]) * v[2] : /off/.test(q) ? v[0] * (1 - v[1] / 100) : v[1] / v[0]); },
  ea: ({ q, a }) => { const [l, r] = q.split('.  ')[0].split(' = '); return at(l, n(a)) === at(r, n(a)); },
  eb: ({ q, a }) => { const [l, r] = q.split('.  ')[0].split(' = '); return at(l, n(a)) === at(r, n(a)); },
  su: ({ q, a }) => { const x = n(/x = (−?\d+)/.exec(q)[1]), y = n((/y = (−?\d+)/.exec(q) || [0, 0])[1]); return at(/what is (.*)\?/.exec(q)[1], x, y) === n(a); },
  ex: ({ q, a }) => { const e = q.replace(/^Expand (and simplify )?/, ''); return [-3, 0, 2, 7].every((x) => at(e, x) === at(a, x)) && !/\(/.test(a); },
  fc: ({ q, a }) => { const e = q.replace('Factorise ', ''); return [-3, 0, 2, 7].every((x) => at(e, x) === at(a, x)) && /\(/.test(a); },
  py: ({ q, a }) => { const [x, y] = nums(q); return near(n(a) ** 2, /short sides/.test(q) ? x * x + y * y : x * x - y * y); },
  pd: ({ q, a }) => { const v = nums(q); return near(n(a), /change/.test(q) ? (Math.abs(v[1] - v[0]) / v[0]) * 100 : v[0] * (1 + (/Increase/.test(q) ? 1 : -1) * v[1] / 100)); },
  ix: ({ q, a }) => { const up = (t) => +t.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)); if (/√/.test(q)) return n(a) ** 2 === nums(q)[0]; if (/Simplify/.test(q)) { const m = q.match(/x([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g).map((t) => up(t.slice(1))); return up(a.slice(1)) === m[0] + m[1]; } return n(a) === (+q[0]) ** up(q[1]); },
  bb: ({ q, a }) => { const v = nums(q); if (/phone/.test(q)) return near(n(a), v[0] * (1 - v[1] / 100)); const u = [v[0] / v[1], v[2] / v[3]], s = nums(a); return s[0] === (u[0] < u[1] ? v[1] : v[3]) && near(s[1], Math.min(...u)) && near(s[2], Math.max(...u)); },
  sp: ({ q, a }) => { const v = nums(q); const d = /scooter/.test(q) ? n(a) : v[0]; return d <= 30 && near(n(a), /scooter/.test(q) ? (v[0] * v[1]) / 60 : /van/.test(q) ? v[0] / (v[1] / 60) : (v[0] / v[1]) * 60); },
  un: ({ q, a }) => { const v = nums(q)[0], f = / km =/.test(q) ? 1000 : / g =/.test(q) ? 1 / 1000 : / L =/.test(q) ? 1000 : / cm = /.test(q) ? 1 / 100 : 10000; return near(n(a), v * f); },
  ti: ({ q, a }) => { if (/bus/.test(q)) { const [x, y] = q.match(/\d+:\d\d (am|pm)/g).map(mins); return n(a) === (y - x + 1440) % 1440; } const d = (+(/(\d+) h/.exec(q) || [0, 0])[1]) * 60 + +(/(\d+) min/.exec(q) || [0, 0])[1]; const e = (mins(q) + d) % 720; const [h, m] = a.split(':').map(Number); return e === (h % 12) * 60 + m; },
  ch: ({ q, a }) => { const v = nums(q); return near(mixed(a), /rain/.test(q) ? (v[0] / 100) * v[1] : /not blue/.test(q) ? (v[0] + v[2]) / (v[0] + v[1] + v[2]) : v[0] / (v[0] + v[1] + v[2])); },
  sl: ({ q, a }) => { const v = nums(q); return near(n(a), /recipe/.test(q) ? (v[1] / v[0]) * v[2] : v[1] * v[2]); },
  gr: ({ q, a }) => { if (/through/.test(q)) { const v = q.match(/−?\d+/g).map(n); return near(n(a), (v[3] - v[1]) / (v[2] - v[0])); } if (/when x/.test(q)) return n(a) === at(/y = (.*?)\. What/.exec(q)[1], n(/x = (\d+)/.exec(q)[1])); const v = q.match(/−?\d+/g).map(n); return [0, 1, 5].every((x) => at(a.slice(4), x) === v[0] * x + v[1]); },
  qd: ({ q, a }) => { const e = /Solve (.*) = 0/.exec(q)[1]; const roots = a.match(/−?\d+/g).map(n); return roots.every((x) => at(e, x) === 0) && (roots.length === 2 ? roots[0] < roots[1] : true); },
};
// "a + ? = 10" and "a × b = ?" need no special reading.
const plain = ({ q, a }) => { const [l, r] = q.replace('?', a).split(' = '); return near(calc(l), calc(r)); };

let made = 0;
for (const s of P.MATHS) {
  const seen = { num: 0, show: 0, time: 0 };
  for (let seed = 1; seed <= 300; seed++) {
    for (const item of P.sheet(s.id, seed, 10)) {
      made++;
      seen[item.kind]++;
      const label = `${s.id}-${seed}: ${item.q} -> ${item.a}`;
      assert(!/NaN|undefined|Infinity|\+ −|− −\d|1x|\b0x/.test(item.q.replace(/\d1x/g, '')), 'badly worded: ' + label);
      assert(!/NaN|undefined|Infinity/.test(item.a), 'bad answer: ' + label);
      assert((checks[s.id] || plain)(item), 'wrong answer: ' + label);
      if (item.kind !== 'show') {
        assert(P.check(item, item.a), 'does not accept its own answer: ' + label);
        assert(P.check(item, item.a.replace('−', '-')), 'does not accept a typed minus: ' + label);
        assert(!P.check(item, item.kind === 'time' ? '13:61' : String(n(item.a) + 1)), 'accepts a wrong answer: ' + label);
        assert(!P.check(item, ''), 'accepts nothing: ' + label);
      }
    }
  }
  const a = JSON.stringify(P.sheet(s.id, 42, 20)), ten = JSON.stringify(P.sheet(s.id, 42, 10));
  assert.strictEqual(a, JSON.stringify(P.sheet(s.id, 42, 20)), 'sheet changed: ' + s.id);
  assert(a.startsWith(ten.slice(0, -1)), 'a longer sheet should begin with the shorter one: ' + s.id);
  assert.deepStrictEqual(P.parseCode(' ' + P.code(s.id, 42).toLowerCase() + ' '), { id: s.id, seed: 42 });
}
assert.strictEqual(new Set(P.MATHS.map((s) => s.id)).size, P.MATHS.length);
assert.strictEqual(P.parseCode('ZZ-1'), null);
assert.strictEqual(P.parseCode('hello'), null);
// A typed answer in another form is still right.
assert(P.check({ a: '1.50', kind: 'num' }, '1.5') && P.check({ a: '1.50', kind: 'num' }, '$1.50') && P.check({ a: '3:05', kind: 'time' }, '03:05'));

for (const k of ['READING', 'WRITING', 'WORDS', 'WRITE']) assert.strictEqual(C[k].length, C.BANDS.length, k);
C.WORDS.forEach((w, i) => assert.strictEqual(new Set(w).size, w.length, `repeated word in band ${i}: ${w.filter((x, j) => w.indexOf(x) !== j)}`));
assert.deepStrictEqual([...new Set(C.READ.map((r) => r.band))], [0, 1, 2, 3, 4, 5]);
for (const t of C.TERMS) for (const d of [t.from, t.to]) assert(![0, 6].includes(new Date(d + 'T12:00').getDay()), 'term date on a weekend: ' + d);
// Dates inside the reading passages fall on the weekdays they name, in 2027 or not at all.
for (const [day, d] of [[2, 9], [4, 11], [5, 5]]) assert.strictEqual(new Date(2027, 2, d).getDay(), day);
console.log(`${made} questions checked across ${P.MATHS.length} skills, all right.`);
