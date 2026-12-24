// ຜູ້ບໍ່ມີສິດ "ຜົນ": ໄດ້ຄະແນນທຸກຟອມ ແຕ່ຂໍ້ມູນທີ່ server ສົ່ງ ບໍ່ມີຊື່/ລະຫັດ/ເວລາຂອງຜູ້ປະເມີນ
const assert = require('node:assert/strict');
const { memStore } = require('./helpers.js'), { handle } = require('../src/server.js'), { YEAR_FORM } = require('../src/scoring.js');
const st = memStore(), tok = {};
for (const c of ['H01', 'S01', 'S02', 'V01', 'HS1']) tok[c] = handle({ a: 'login', code: c, pin: '1234' }, st).token;
const as = (c, a, q) => { const r = handle({ a, t: tok[c], ...q }, st); assert.ok(r.ok, r.err); return r.boot; };
const F = YEAR_FORM.id, P = 'peer-spec', n = as('H01', 'boot').config.forms.find(f => f.id === P).items.length;
as('H01', 'evalAdd', { emps: ['S01'], fids: [P], raters: ['S02', 'V01'] });
as('H01', 'evalAdd', { emps: ['S01'], fids: [F], raters: ['HS1', 'S02'] });
as('H01', 'roundStatus', { id: 'R2026', status: 'eval' });
as('S02', 'answerSubmit', { form: 3, emp: 'S01', fid: P, ans: { v: Array(n).fill(60) } });
as('V01', 'answerSubmit', { form: 3, emp: 'S01', fid: P, ans: { v: Array(n).fill(90) } });
as('S02', 'answerSubmit', { form: 5, emp: 'S01', fid: F, ans: { v: Array(21).fill(3) } });
as('HS1', 'answerSubmit', { form: 5, emp: 'S01', fid: F, ans: { v: Array(21).fill(5) } });
const mine = b => b.results.find(x => x.emp === 'S01');
const check = (b, who) => {
  const r = mine(b);
  assert.deepEqual(r.forms, [{ form: 3, fid: P, sc: 90 }, { form: 3, fid: P, sc: 60 }], who);
  assert.deepEqual(r.year.map(y => y.sc), [5, 3]);
  assert.ok(!/"(S02|V01|HS1)"|"by"|"at"/.test(JSON.stringify(r)), who);
};
check(as('S01', 'boot'), 'S01'); assert.equal(as('S01', 'boot').hr, null);
as('H01', 'roundStatus', { id: 'R2026', status: 'closed' });
const pub = as('H01', 'roundStatus', { id: 'R2026', status: 'published' });
check(as('HS1', 'boot'), 'HS1');                                              // ຫົວໜ້າ ຫຼັງປະກາດ
assert.deepEqual(mine(pub).year.map(y => y.by).sort(), ['HS1', 'S02']);       // HR ຍັງເຫັນຊື່
console.log('anon: passed');
