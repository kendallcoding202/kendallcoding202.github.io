/* Tutor Daybook: question makers.
 *
 * Every maths skill has a make(r) that returns { q, a, kind, svg?, t? }.
 *   q     the question, plain text (3/4 is drawn as a stacked fraction)
 *   a     the answer, as text
 *   kind  'num'  a number the child can type on the keypad
 *         'time' a clock time such as 3:25
 *         'show' the tutor shows the answer and says if it was right
 *   t     wording for a text message, where the page shows a picture instead
 *
 * Questions come from a seeded random stream, so a sheet number such as
 * TT5-482 always brings back the same questions and the same answers.
 */
(function (root) {
  'use strict';

  // ---- random stream ------------------------------------------------------
  function stream(seed) {
    let a = seed >>> 0;
    const next = () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));
    const pick = (list) => list[int(0, list.length - 1)];
    const two = (list) => {
      const x = pick(list);
      let y = pick(list);
      while (y === x) y = pick(list);
      return [x, y];
    };
    return { next, int, pick, two };
  }
  function hash(text) {
    let h = 2166136261;
    for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return h >>> 0;
  }

  // ---- helpers ------------------------------------------------------------
  const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
  const round = (n, dp) => Math.round((n + Number.EPSILON) * 10 ** dp) / 10 ** dp;
  const minus = (n) => String(n).replace('-', '−');
  const num = (q, a, more) => ({ q, a: minus(a), kind: 'num', ...more });
  const show = (q, a, more) => ({ q, a, kind: 'show', ...more });
  const dollars = (cents) => '$' + (cents % 100 ? (cents / 100).toFixed(2) : cents / 100);
  const cents = (c) => (c % 100 ? (c / 100).toFixed(2) : String(c / 100));
  const frac = (n, d) => {
    const g = gcd(n, d);
    n /= g; d /= g;
    if (d === 1) return String(n);
    return n > d ? `${Math.floor(n / d)} ${n % d}/${d}` : `${n}/${d}`;
  };
  // "3x", "x", "−x"
  const term = (k, v) => (k === 1 ? v : k === -1 ? '−' + v : minus(k) + v);
  const plus = (n) => (n < 0 ? ` − ${-n}` : ` + ${n}`);
  const plusTerm = (k, v) => (k < 0 ? ` − ${term(-k, v)}` : ` + ${term(k, v)}`);
  const clock12 = (mins) => {
    const h = Math.floor(mins / 60) % 12 || 12;
    return `${h}:${String(mins % 60).padStart(2, '0')}`;
  };
  const clockAp = (mins) => `${clock12(mins)} ${Math.floor(mins / 60) % 24 < 12 ? 'am' : 'pm'}`;

  const KIDS = ['Tere', 'Ina', 'Mana', 'Moana', 'Teariki', 'Mere', 'Tama', 'Vaine'];
  const THINGS = ['mangoes', 'coconuts', 'pawpaws', 'bananas', 'limes', 'shells'];
  const PLACES = ['Avarua', 'Muri', 'Arorangi', 'Titikaveka', 'Nikao', 'Matavera'];

  function clockFace(h, m) {
    const at = (deg, len) => {
      const r = ((deg - 90) * Math.PI) / 180;
      return `${(50 + len * Math.cos(r)).toFixed(1)}" y2="${(50 + len * Math.sin(r)).toFixed(1)}`;
    };
    let s = '<svg class="clock" viewBox="0 0 100 100" role="img" aria-label="A clock face"><circle cx="50" cy="50" r="47"/>';
    for (let i = 1; i <= 12; i++) {
      const r = ((i * 30 - 90) * Math.PI) / 180;
      s += `<text x="${(50 + 37 * Math.cos(r)).toFixed(1)}" y="${(50 + 37 * Math.sin(r) + 3.6).toFixed(1)}">${i}</text>`;
    }
    s += `<line class="hour" x1="50" y1="50" x2="${at((h % 12) * 30 + m / 2, 20)}"/>`;
    s += `<line class="minute" x1="50" y1="50" x2="${at(m * 6, 30)}"/><circle class="pin" cx="50" cy="50" r="2.6"/></svg>`;
    return s;
  }

  // ---- maths skills -------------------------------------------------------
  // band 0: Years 1-2 ... band 5: Years 11-13
  const MATHS = [
    { id: 'cnt', band: 0, name: 'Counting to 20, before and after', make(r) {
      const n = r.int(2, 19);
      return r.pick([
        () => num(`What number comes after ${n}?`, n + 1),
        () => num(`What number comes before ${n}?`, n - 1),
        () => num(`What number is between ${n - 1} and ${n + 1}?`, n),
      ])();
    } },
    { id: 'pt', band: 0, name: 'Pairs that make 10', make(r) {
      const n = r.int(0, 10);
      return num(r.pick([`${n} + ? = 10`, `? + ${n} = 10`, `10 − ${n} = ?`]), 10 - n);
    } },
    { id: 'at', band: 0, name: 'Adding within 10', make(r) {
      const s = r.int(2, 10), a = r.int(1, s - 1);
      return num(`${a} + ${s - a} = ?`, s);
    } },
    { id: 'st', band: 0, name: 'Taking away within 10', make(r) {
      const a = r.int(2, 10), b = r.int(1, a);
      return num(`${a} − ${b} = ?`, a - b);
    } },
    { id: 'aw', band: 0, name: 'Adding and taking away within 20', make(r) {
      const s = r.int(11, 20), a = r.int(Math.max(2, s - 12), Math.min(12, s - 2));
      return r.pick([() => num(`${a} + ${s - a} = ?`, s), () => num(`${s} − ${a} = ?`, s - a)])();
    } },
    { id: 'sk', band: 0, name: 'Skip counting in 2s, 5s and 10s', make(r) {
      const k = r.pick([2, 5, 10]), s = k * r.int(0, 8);
      return num(`${s}, ${s + k}, ${s + 2 * k}, ?`, s + 3 * k);
    } },
    { id: 'sa', band: 0, name: 'Story problems to 20', make(r) {
      const [k, j] = r.two(KIDS), t = r.pick(THINGS), a = r.int(4, 12), b = r.int(2, Math.min(8, a - 1));
      return r.pick([
        () => num(`${k} has ${a} ${t}. ${j} gives ${k} ${b} more. How many ${t} does ${k} have now?`, a + b),
        () => num(`${k} has ${a} ${t} and gives ${b} to ${j}. How many ${t} are left?`, a - b),
        () => num(`${k} has ${a} ${t}. ${j} has ${b}. How many more does ${k} have?`, a - b),
      ])();
    } },

    { id: 'pv', band: 1, name: 'Hundreds, tens and ones', make(r) {
      const d = [r.int(1, 9), r.int(1, 9), r.int(1, 9)];
      while (d[1] === d[0]) d[1] = r.int(1, 9);
      while (d[2] === d[0] || d[2] === d[1]) d[2] = r.int(1, 9);
      const n = d[0] * 100 + d[1] * 10 + d[2], i = r.int(0, 2);
      return r.pick([
        () => num(`What is the ${d[i]} worth in ${n}?`, d[i] * [100, 10, 1][i]),
        () => num(`${d[0] * 100} + ${d[1] * 10} + ${d[2]} = ?`, n),
        () => num(`What is 10 more than ${n}?`, n + 10),
      ])();
    } },
    { id: 'ad', band: 1, name: 'Adding two-digit numbers', make(r) {
      const a = r.int(12, 78), b = r.int(11, 99 - Math.min(a, 78));
      return num(`${a} + ${b} = ?`, a + b);
    } },
    { id: 'sd', band: 1, name: 'Taking away two-digit numbers', make(r) {
      const a = r.int(31, 99), b = r.int(11, a - 5);
      return num(`${a} − ${b} = ?`, a - b);
    } },
    { id: 'te', band: 1, name: '2, 3, 4, 5 and 10 times tables', make(r) {
      const a = r.pick([2, 3, 4, 5, 10]), b = r.int(2, 10);
      return num(r.pick([`${a} × ${b} = ?`, `${b} × ${a} = ?`]), a * b);
    } },
    { id: 'hq', band: 1, name: 'Halves, thirds, quarters and fifths of a number', make(r) {
      const d = r.pick([2, 3, 4, 5]), n = r.int(2, 10);
      return num(`1/${d} of ${d * n} = ?`, n);
    } },
    { id: 'ck', band: 1, name: 'Telling the time', make(r) {
      const h = r.int(1, 12), m = 5 * r.int(0, 11);
      const near = m === 0 ? `right on the ${h}` : m <= 30 ? `a bit past the ${h}` : `nearly at the ${(h % 12) + 1}`;
      return { q: 'What time is it?', a: `${h}:${String(m).padStart(2, '0')}`, kind: 'time', svg: clockFace(h, m), key: `${h}:${m}`,
        t: `The long hand points at ${m / 5 || 12}. The short hand is ${near}. What time is it?` };
    } },
    { id: 'mc', band: 1, name: 'Money and change', make(r) {
      const pay = r.pick([500, 1000, 2000]), cost = 10 * r.int(8, pay / 10 - 5), k = r.pick(KIDS);
      const x = 10 * r.int(10, 60), y = 10 * r.int(10, 60);
      return r.pick([
        () => num(`${k} buys lunch for ${dollars(cost)} and pays with ${dollars(pay)}. How much change, in dollars?`, cents(pay - cost)),
        () => num(`A drink is ${dollars(x)} and a pie is ${dollars(y)}. How much altogether, in dollars?`, cents(x + y)),
      ])();
    } },
    { id: 'sb', band: 1, name: 'Story problems to 100', make(r) {
      const [k, j] = r.two(KIDS), t = r.pick(THINGS), a = r.int(25, 60), b = r.int(12, 24), g = r.pick([2, 3, 4, 5, 10]), n = r.int(3, 9);
      return r.pick([
        () => num(`${k} picks ${a} ${t} and ${j} picks ${b}. How many ${t} altogether?`, a + b),
        () => num(`There are ${a} ${t} at the market stall. ${b} are sold. How many are left?`, a - b),
        () => num(`${k} packs ${t} into ${n} bags with ${g} in each bag. How many ${t} is that?`, n * g),
        () => num(`${g} children share ${n * g} ${t} fairly. How many does each child get?`, n),
      ])();
    } },

    { id: 'ta', band: 2, name: 'All the times tables to 12', make(r) {
      const a = r.int(3, 12), b = r.int(3, 12);
      return num(`${a} × ${b} = ?`, a * b);
    } },
    { id: 'df', band: 2, name: 'Division facts', make(r) {
      const a = r.int(2, 12), b = r.int(2, 12);
      return num(`${a * b} ÷ ${a} = ?`, b);
    } },
    { id: 'ah', band: 2, name: 'Adding and taking away three-digit numbers', make(r) {
      const a = r.int(230, 890), b = r.int(110, a - 60);
      return r.pick([() => num(`${a} + ${b} = ?`, a + b), () => num(`${a} − ${b} = ?`, a - b)])();
    } },
    { id: 'mo', band: 2, name: 'Multiplying by a one-digit number', make(r) {
      const a = r.int(13, 98), b = r.int(3, 9);
      return num(`${a} × ${b} = ?`, a * b);
    } },
    { id: 'ef', band: 2, name: 'Equal fractions', make(r) {
      const [n, d] = r.pick([[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5], [5, 6]]), k = r.int(2, 6);
      return r.pick([() => num(`${n}/${d} = ?/${d * k}`, n * k), () => num(`${n * k}/${d * k} = ?/${d}`, n)])();
    } },
    { id: 'dc', band: 2, name: 'Adding and taking away decimals', make(r) {
      const dp = r.pick([10, 100]), a = r.int(2 * dp, 20 * dp), b = r.int(dp, a - dp / 2);
      const s = (n) => String(round(n / dp, 2));
      return r.pick([() => num(`${s(a)} + ${s(b)} = ?`, s(a + b)), () => num(`${s(a)} − ${s(b)} = ?`, s(a - b))])();
    } },
    { id: 'ap', band: 2, name: 'Area and perimeter of rectangles', make(r) {
      const l = r.int(4, 15), w = r.int(2, l - 1), what = r.pick(['A garden', 'A yard', 'A taro patch', 'A car park']);
      return r.pick([
        () => num(`${what} is ${l} m long and ${w} m wide. What is its area, in square metres?`, l * w),
        () => num(`${what} is ${l} m long and ${w} m wide. How far is it all the way around, in metres?`, 2 * (l + w)),
      ])();
    } },
    { id: 'sc', band: 2, name: 'Story problems with two steps', make(r) {
      const [k, j] = r.two(KIDS), t = r.pick(THINGS), n = r.int(4, 9), g = r.int(6, 12), x = r.int(5, 20), p = r.int(2, 6);
      return r.pick([
        () => num(`${k} fills ${n} boxes with ${g} ${t} each and has ${x} left over. How many ${t} were there?`, n * g + x),
        () => num(`${k} sells ${n} bags of ${t} at $${p} each and spends $${Math.min(x, n * p - 1)} on petrol. How many dollars are left?`, n * p - Math.min(x, n * p - 1)),
        () => num(`${k} has ${n * g} ${t}, gives half of them to ${j}, then loses 1. How many are left?`, (n * g) / 2 - 1),
      ].slice(0, (n * g) % 2 ? 2 : 3))();
    } },

    { id: 'ml', band: 3, name: 'Multiplying two-digit numbers', make(r) {
      const a = r.int(12, 89), b = r.int(12, 49);
      return num(`${a} × ${b} = ?`, a * b);
    } },
    { id: 'dr', band: 3, name: 'Dividing, with remainders', make(r) {
      const d = r.int(3, 9), n = r.int(11, 45), m = r.int(0, d - 1);
      return show(`${d * n + m} ÷ ${d} = ?`, m ? `${n} remainder ${m}` : String(n));
    } },
    { id: 'fa', band: 3, name: 'Adding and taking away fractions', make(r) {
      const b = r.pick([2, 3, 4, 5, 6, 8]);
      let d = r.pick([2, 3, 4, 5, 6, 8, 10]);
      while (d === b) d = r.pick([2, 3, 4, 5, 6, 8, 10]);
      let a = r.int(1, b - 1), c = r.int(1, d - 1);
      const add = r.next() < 0.5;
      if (add) return show(`${a}/${b} + ${c}/${d} = ?`, frac(a * d + c * b, b * d));
      if (a * d === c * b) return show(`${a}/${b} − ${c}/${d} = ?`, '0');
      return a * d > c * b
        ? show(`${a}/${b} − ${c}/${d} = ?`, frac(a * d - c * b, b * d))
        : show(`${c}/${d} − ${a}/${b} = ?`, frac(c * b - a * d, b * d));
    } },
    { id: 'pc', band: 3, name: 'Percentages of an amount', make(r) {
      const p = r.pick([10, 20, 25, 30, 50, 75, 5, 15]), n = 20 * r.int(1, 15);
      return num(`${p}% of ${n} = ?`, (p * n) / 100);
    } },
    { id: 'ng', band: 3, name: 'Negative numbers', make(r) {
      const a = r.int(-12, 9), b = r.int(2, 14);
      return r.pick([
        () => num(`${minus(a)} − ${b} = ?`, a - b),
        () => num(`${minus(-b)} + ${Math.abs(a) + 1} = ?`, Math.abs(a) + 1 - b),
        () => num(`${minus(a)} − (−${b}) = ?`, a + b),
      ])();
    } },
    { id: 'oo', band: 3, name: 'Order of operations', make(r) {
      const a = r.int(2, 9), b = r.int(2, 9), c = r.int(2, 9), d = r.int(2, 6);
      return r.pick([
        () => num(`${a} + ${b} × ${c} = ?`, a + b * c),
        () => num(`(${a} + ${b}) × ${c} = ?`, (a + b) * c),
        () => num(`${b * c + a} − ${b} × ${c} = ?`, a),
        () => num(`${a * d} ÷ ${d} + ${b} × ${c} = ?`, a + b * c),
      ])();
    } },
    { id: 'ra', band: 3, name: 'Sharing in a ratio', make(r) {
      let a = r.int(1, 4), b = r.int(2, 5);
      while (gcd(a, b) !== 1 || a === b) { a = r.int(1, 4); b = r.int(2, 5); }
      const u = r.int(3, 12), [k, j] = r.two(KIDS);
      return num(`${k} and ${j} share $${u * (a + b)} in the ratio ${a} : ${b}. How many dollars does ${j} get?`, u * b);
    } },
    { id: 'me', band: 3, name: 'Averages (the mean)', make(r) {
      const n = r.pick([4, 5]), mean = r.int(5, 15), v = [];
      let left = 0;
      for (let i = 0; i < n - 1; i++) {
        const lo = Math.max(-4, -left - 4 * (n - 1 - i)), hi = Math.min(4, -left + 4 * (n - 1 - i));
        const off = r.int(lo, hi);
        v.push(mean + off);
        left += off;
      }
      v.push(mean - left);
      return num(`Find the mean of ${v.join(', ')}.`, mean);
    } },
    { id: 'sf', band: 3, name: 'Story problems with rates and percentages', make(r) {
      const k = r.pick(KIDS), kg = r.int(3, 8), per = r.int(3, 9), more = r.int(9, 14), p = r.pick([10, 20, 25, 50]), price = 20 * r.int(2, 8);
      return r.pick([
        () => num(`${kg} kg of fish costs $${kg * per}. How many dollars does ${more} kg cost?`, more * per),
        () => num(`A $${price} bag is ${p}% off. How many dollars does ${k} pay?`, price - (price * p) / 100),
        () => num(`${k} saves $${per} a week. How many weeks to save $${per * more}?`, more),
      ])();
    } },

    { id: 'ea', band: 4, name: 'Solving equations like 3x + 5 = 20', make(r) {
      const a = r.int(2, 9), x = r.int(-6, 12), b = r.pick([-1, 1]) * r.int(1, 15);
      return num(`${a}x${plus(b)} = ${minus(a * x + b)}.  x = ?`, x);
    } },
    { id: 'eb', band: 4, name: 'Equations with x on both sides', make(r) {
      const c = r.int(1, 5), a = c + r.int(1, 5), x = r.int(-5, 10), b = r.int(1, 12), d = (a - c) * x + b;
      return num(`${a}x + ${b} = ${term(c, 'x')}${d === 0 ? '' : plus(d)}.  x = ?`, x);
    } },
    { id: 'su', band: 4, name: 'Putting numbers into a formula', make(r) {
      const x = r.int(2, 9), y = r.int(-5, 6), a = r.int(2, 6), b = r.int(2, 5);
      return r.pick([
        () => num(`If x = ${x} and y = ${minus(y)}, what is ${a}x + ${b}y?`, a * x + b * y),
        () => num(`If x = ${x}, what is ${a}x² − ${b}?`, a * x * x - b),
        () => num(`If x = ${x} and y = ${minus(y)}, what is ${a}(x + y)?`, a * (x + y)),
      ])();
    } },
    { id: 'ex', band: 4, name: 'Expanding brackets', make(r) {
      const a = r.int(2, 9), b = r.pick([-1, 1]) * r.int(1, 9), p = r.int(1, 7), q = r.pick([-1, 1]) * r.int(1, 7), k = r.int(2, 5);
      return r.pick([
        () => show(`Expand ${a}(${k}x${plus(b)})`, `${a * k}x${plus(a * b)}`),
        () => show(`Expand and simplify (x + ${p})(x${plus(q)})`, `x²${p + q ? plusTerm(p + q, 'x') : ''}${plus(p * q)}`),
      ])();
    } },
    { id: 'fc', band: 4, name: 'Factorising', make(r) {
      const p = r.int(1, 8), q = r.pick([-1, 1]) * r.int(1, 8), g = r.int(2, 9);
      let m = r.int(1, 7), n = r.int(1, 9);
      while (gcd(m, n) !== 1) { m = r.int(1, 7); n = r.int(1, 9); }
      return r.pick([
        () => show(`Factorise ${g * m}x + ${g * n}`, `${g}(${term(m, 'x')} + ${n})`),
        () => show(`Factorise x²${p + q ? plusTerm(p + q, 'x') : ''}${plus(p * q)}`, p === q ? `(x + ${p})²` : `(x + ${p})(x${plus(q)})`),
      ])();
    } },
    { id: 'py', band: 4, name: 'Pythagoras', make(r) {
      const [a, b, c] = r.pick([[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29], [9, 40, 41]]), k = c < 20 ? r.int(1, 3) : 1;
      return r.pick([
        () => num(`The two short sides of a right-angled triangle are ${a * k} cm and ${b * k} cm. How long is the longest side, in cm?`, c * k),
        () => num(`A right-angled triangle has a longest side of ${c * k} cm and one short side of ${a * k} cm. How long is the other side, in cm?`, b * k),
        () => num(`A ${c * k} m wire runs from the top of a pole to the ground, ${a * k} m from its foot. How tall is the pole, in metres?`, b * k),
      ])();
    } },
    { id: 'pd', band: 4, name: 'Percentage increase and decrease', make(r) {
      const p = r.pick([5, 10, 15, 20, 25, 30, 40]), n = 20 * r.int(2, 20), up = r.next() < 0.5, v = (n * (100 + (up ? p : -p))) / 100;
      return r.pick([
        () => num(`${up ? 'Increase' : 'Decrease'} ${n} by ${p}%.`, v),
        () => num(`A price goes ${up ? 'up' : 'down'} from $${n} to $${cents(v * 100)}. What is the percentage change?`, p),
      ])();
    } },
    { id: 'ix', band: 4, name: 'Powers and roots', make(r) {
      const b = r.int(2, 5), n = r.int(2, b > 3 ? 3 : 4), s = r.int(2, 15), sup = '⁰¹²³⁴⁵⁶⁷⁸⁹', m = r.int(2, 6), k = r.int(2, 9 - m > 1 ? 9 - m : 2);
      return r.pick([
        () => num(`${b}${sup[n]} = ?`, b ** n),
        () => num(`√${s * s} = ?`, s),
        () => show(`Simplify x${sup[m]} × x${sup[k]}`, `x${m + k > 9 ? sup[1] + sup[m + k - 10] : sup[m + k]}`),
      ])();
    } },

    { id: 'bb', band: 5, name: 'Discounts and best buys', make(r) {
      const p = r.pick([10, 15, 20, 25, 30, 40]), n = 20 * r.int(3, 30), a = r.pick([2, 3, 4]), b = a + r.int(2, 4);
      const ua = 10 * r.int(15, 60), ub = ua + 10 * r.pick([-3, -2, -1, 1, 2, 3]);
      return r.pick([
        () => num(`A $${n} phone is ${p}% off. What is the sale price, in dollars?`, n - (n * p) / 100),
        () => show(`Rice is ${dollars(ua * a)} for ${a} kg or ${dollars(ub * b)} for ${b} kg. Which is the better buy?`,
          `The ${ua < ub ? a : b} kg bag: ${dollars(Math.min(ua, ub))} a kilo, not ${dollars(Math.max(ua, ub))}`),
      ])();
    } },
    { id: 'sp', band: 5, name: 'Speed, distance and time', make(r) {
      // Rarotonga is about 32 km around, so no trip is longer than 30 km.
      const v = 10 * r.int(2, 5), h = r.pick([12, 15, 18, 24, 30, 36, 45, 48, 60].filter((m) => (v * m) % 60 === 0 && (v * m) / 60 <= 30)), d = (v * h) / 60;
      const [p, q] = r.two(PLACES);
      return r.pick([
        () => num(`A scooter travels at ${v} km/h for ${h} minutes. How many kilometres is that?`, d),
        () => num(`A van covers ${d} km in ${h} minutes. What is its average speed, in km/h?`, v),
        () => num(`A driver goes ${d} km from ${p} to ${q} the long way round, at an average of ${v} km/h. How many minutes does it take?`, h),
      ])();
    } },
    { id: 'un', band: 5, name: 'Converting units', make(r) {
      const a = r.int(12, 95) / 10, b = 50 * r.int(5, 90), m = r.int(3, 48) * 5;
      return r.pick([
        () => num(`${a} km = ? m`, round(a * 1000, 0)),
        () => num(`${b} g = ? kg`, b / 1000),
        () => num(`${a} L = ? mL`, round(a * 1000, 0)),
        () => num(`${m} cm = ? m`, m / 100),
        () => num(`${a} m² = ? cm²`, round(a * 10000, 0)),
      ])();
    } },
    { id: 'ti', band: 5, name: 'Timetables and lengths of time', make(r) {
      const s = 5 * r.int(84, 200), d = 5 * r.int(5, 40), [p, q] = r.two(PLACES);
      const hm = d < 60 ? `${d} minutes` : `${Math.floor(d / 60)} h${d % 60 ? ` ${d % 60} min` : ''}`;
      return r.pick([
        () => num(`A bus leaves ${p} at ${clockAp(s)} and reaches ${q} at ${clockAp(s + d)}. How many minutes is the trip?`, d),
        () => ({ q: `A film starts at ${clockAp(s)} and lasts ${hm}. What time does it finish?`, a: clock12(s + d), kind: 'time' }),
      ])();
    } },
    { id: 'ch', band: 5, name: 'Chance', make(r) {
      const a = r.int(2, 8), b = r.int(2, 8), c = r.int(1, 6), n = a + b + c, p = r.pick([10, 20, 25, 30, 40, 60]), t = r.pick([50, 100, 200, 300]);
      return r.pick([
        () => show(`A bag holds ${a} red, ${b} blue and ${c} white counters. One is taken without looking. What is the chance it is red?`, frac(a, n)),
        () => show(`A bag holds ${a} red, ${b} blue and ${c} white counters. One is taken without looking. What is the chance it is not blue?`, frac(a + c, n)),
        () => num(`The chance of rain on any day is ${p}%. In ${t} days, about how many days of rain would you expect?`, (p * t) / 100),
      ])();
    } },
    { id: 'sl', band: 5, name: 'Scaling recipes and plans', make(r) {
      const serves = r.pick([4, 5, 6]), each = r.int(3, 12) * 10, want = serves + r.int(2, 14), km = r.int(3, 18), sc = r.pick([2, 4, 5]);
      return r.pick([
        () => num(`A recipe for ${serves} people uses ${serves * each} g of flour. How many grams for ${want} people?`, want * each),
        () => num(`On a plan, 1 cm stands for ${sc} m. A fence is ${km} cm long on the plan. How long is the real fence, in metres?`, km * sc),
      ])();
    } },
    { id: 'gr', band: 5, name: 'Straight lines and gradient', make(r) {
      const m = r.pick([-4, -3, -2, -1, 1, 2, 3, 4]), c = r.int(-6, 6), x1 = r.int(-3, 3), run = r.int(1, 5);
      return r.pick([
        () => num(`What is the gradient of the line through (${minus(x1)}, ${minus(m * x1 + c)}) and (${minus(x1 + run)}, ${minus(m * (x1 + run) + c)})?`, m),
        () => num(`y = ${term(m, 'x')}${c ? plus(c) : ''}. What is y when x = ${run + 1}?`, m * (run + 1) + c),
        () => show(`A line has gradient ${minus(m)} and crosses the y-axis at ${minus(c)}. Write its equation.`, `y = ${term(m, 'x')}${c ? plus(c) : ''}`),
      ])();
    } },
    { id: 'qd', band: 5, name: 'Solving quadratics', make(r) {
      let p = r.int(-8, 8), q = r.int(-8, 8);
      while (p === 0 || q === 0 || p === -q) { p = r.int(-8, 8); q = r.int(-8, 8); }
      const lo = Math.min(p, q), hi = Math.max(p, q);
      return show(`Solve x²${plusTerm(-(p + q), 'x')}${plus(p * q)} = 0`, p === q ? `x = ${minus(p)}` : `x = ${minus(lo)} or x = ${minus(hi)}`);
    } },
  ];

  const byId = Object.fromEntries(MATHS.map((m) => [m.id, m]));

  // A sheet number is the skill's letters and a number, such as TA-482.
  function sheet(id, seed, count) {
    const skill = byId[id];
    if (!skill) return null;
    const r = stream(hash(`${id}:${seed}`));
    const seen = new Set(), list = [];
    let spare = 400;
    while (list.length < count) {
      const x = skill.make(r), key = x.key || x.q;
      if (seen.has(key) && spare-- > 0) continue;
      seen.add(key);
      list.push(x);
    }
    return list;
  }
  const code = (id, seed) => `${id.toUpperCase()}-${seed}`;
  function parseCode(text) {
    const m = /^\s*([a-z]{2,3})\s*[-–— ]?\s*(\d{1,4})\s*$/i.exec(text || '');
    if (!m || !byId[m[1].toLowerCase()]) return null;
    return { id: m[1].toLowerCase(), seed: Number(m[2]) };
  }
  // Is what the child typed right?
  function check(item, typed) {
    const t = String(typed).trim().replace(/−/g, '-').replace(/^\$/, '');
    const a = item.a.replace(/−/g, '-');
    if (!t) return false;
    if (item.kind === 'time') return t.replace(/^0(?=\d:)/, '') === a;
    return /^-?(\d+\.?\d*|\.\d+)$/.test(t) && Math.abs(Number(t) - Number(a)) < 1e-9;
  }

  const api = { MATHS, byId, sheet, code, parseCode, check, stream, hash };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Practice = api;
})(typeof self !== 'undefined' ? self : this);
