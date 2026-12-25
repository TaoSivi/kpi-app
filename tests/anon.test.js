// ຜູ້ບໍ່ມີສິດ "ຜົນ": ໄດ້ຄະແນນທຸກຟອມ ແຕ່ຂໍ້ມູນທີ່ server ສົ່ງ ບໍ່ມີຊື່/ລະຫັດ/ເວລາຂອງຜູ້ປະເມີນ
const assert = require('node:assert/strict');
const { memStore } = require('./helpers.js'), { handleCm: handle } = require('./helpers.js'), { YEAR_FORM } = require('../src/scoring.js');
const st = memStore(), tok = {};
for (const c of ['H01', 'S01', 'S02', 'V01', 'HS1']) tok[c] = handle({ a: 'login', code: c, pin: '1234' }, st).token;
const as = (c, a, q) => { const r = handle({ a, t: tok[c], ...q }, st); assert.ok(r.ok, r.err); return r.boot; };
const F = YEAR_FORM.id, P = 'peer-spec', n = as('H01', 'boot').config.forms.find(f => f.id === P).items.length;
as('H01', 'evalAdd', { emps: ['S01'], fids: [P], raters: ['S02', 'V01'] });
as('H01', 'evalAdd', { emps: ['S01'], fids: [F], raters: ['HS1'] });
as('H01', 'roundStatus', { id: 'R2026', status: 'eval' });
as('S02', 'answerSubmit', { form: 3, emp: 'S01', fid: P, ans: { v: Array(n).fill(60), note: 'ZQNOTE', cm: { 'v.0': 'ZQCM' } } });
as('V01', 'answerSubmit', { form: 3, emp: 'S01', fid: P, ans: { v: [100].concat(Array(n - 1).fill(90)) } });
as('HS1', 'answerSubmit', { form: 5, emp: 'S01', fid: F, ans: { v: [4].concat(Array(20).fill(5)), note: 'A' } });
// ຂໍ້ມູນເກົ່າ ກ່ອນຈຳກັດ 1 ຄົນ: S02 ເຄີຍສົ່ງແລ້ວ
st.raw().peers.push({ round: 'R2026', emp: 'S01', by: 'S02', form: 5, fid: F });
const a5 = st.raw().answers.find(a => a.form === 5); a5.ans.cm = {};
st.raw().answers.push({ ...a5, id: 'old2', by: 'S02', ans: { ...a5.ans, v: Array(21).fill(3), note: 'B', cm: { 'v.0': 'b' } } });
const mine = b => b.results.find(x => x.emp === 'S01');
const check = (b, who) => {
  const r = mine(b);
  assert.equal(r.forms.length, 1, who);                                               // ລວມເປັນໃບດຽວ: ສະເລ່ຍລາຍຂໍ້, ບໍ່ມີຄະແນນຂອງແຕ່ລະຄົນ
  const [f] = r.forms; assert.deepEqual([f.form, f.fid, f.n], [3, P, 2]); assert.equal(f.sc, r.peerAvg);
  assert.deepEqual(f.pv.v, [80].concat(Array(n - 1).fill(75)));
  assert.ok(!JSON.stringify(b).includes('ZQ'), who);                                  // ຄຳເຫັນຂອງເພື່ອນ ບໍ່ສົ່ງ
  assert.deepEqual(r.year, [{ n: 2, v: [3.5].concat(Array(20).fill(4)), note: 'A / B', cm: { 'v.0': 'b' }, sc: 3.98 }]);   // ຟອມ KPI ລວມ: ໃບດຽວ, ສະເລ່ຍ
  assert.ok(!/"(S02|V01|HS1)"|"by"|"at"/.test(JSON.stringify(r)), who);
};
check(as('S01', 'boot'), 'S01'); assert.equal(as('S01', 'boot').hr, null);
as('H01', 'roundStatus', { id: 'R2026', status: 'closed' });
const pub = as('H01', 'roundStatus', { id: 'R2026', status: 'published' });
check(as('HS1', 'boot'), 'HS1');                                              // ຫົວໜ້າ ຫຼັງປະກາດ
assert.deepEqual(mine(pub).year.map(y => y.by).sort(), ['HS1', 'S02']);       // HR ຍັງເຫັນຊື່
// ຂໍ້ມູນອື່ນໃນ boot: ບໍ່ບອກວ່າໃຜເປັນຜູ້ປະເມີນລວມຂອງໃຜ, ແລະ KPI ທີ່ຫົວໜ້າເຫັນ ບໍ່ມີຄະແນນເພື່ອນທີ່ HR ກອກ
as('H01', 'roundCreate', { name: 'ປີ 2027' });
as('H01', 'kpiUpload', { list: [{ emp: 'S01', items: [{ t: 'x', w: 75 }] }] });
as('H01', 'evalAdd', { emps: ['S01'], fids: ['overall:SPEC'], raters: ['HS1'] });
as('H01', 'peerSet', { emp: 'S01', v: 77 });
const hs = as('HS1', 'boot'), s1 = as('S01', 'boot'), k = b => b.kpi.find(x => x.emp === 'S01');
assert.ok(k(hs) && k(hs).items.length); assert.ok(!JSON.stringify(k(hs)).includes('peerHR')); assert.equal(k(as('H01', 'boot')).ex.peerHR, 77);
for (const b of [hs, s1]) { assert.ok(!('own' in b.me)); assert.ok(b.staff.every(s => !('own' in s))); }
assert.equal(as('H01', 'boot').staff.find(s => s.code === 'S01').own, 'HS1');
as('H01', 'roleSave', { role: { code: 'STAFFONLY', name: 'x', perms: ['staff'] } });
st.raw().staff.find(s => s.code === 'V01').roles = ['STAFFONLY'];
const so = as('V01', 'boot'); assert.deepEqual([so.hr.evals, so.hr.assign, so.hr.peers], [[], [], []]);
console.log('anon: passed');
