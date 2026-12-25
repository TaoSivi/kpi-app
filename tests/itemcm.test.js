// ຄຳເຫັນຕໍ່ຂໍ້ (ans.cm): ທຸກຟອມ, ບັງຄັບສະເພາະ 1/2/5 ແລະ <75% ຫຼື 95–100%, ບໍ່ປ່ຽນຄະແນນ, ບໍ່ເປີດເຜີຍຄຳເຫັນຂອງເພື່ອນໃຫ້ເຈົ້າຕົວ
const assert = require('node:assert/strict');
const { handle } = require('../src/server.js');
const { YEAR_FORM } = require('../src/scoring.js');
const { memStore } = require('./helpers.js');
const store = memStore(), tok = {};
for (const c of ['H01', 'HS1', 'S01']) tok[c] = handle({ a: 'login', code: c, pin: '1234' }, store).token;
const as = (c, a, x) => handle(Object.assign({ a, t: tok[c] }, x || {}), store), ok = r => { assert.equal(r.ok, true, r.err); return r.boot; };

let b = ok(as('H01', 'boot'));
const e = b.staff.find(s => s.code === 'S01'), g = b.config.groups[e.group];
ok(as('H01', 'kpiUpload', { list: [{ emp: 'S01', items: [{ t: 'a', target: '', w: g.w[0] - 10 }, { t: 'b', target: '', w: 10 }], ex: { iii: [{ t: 'x', w: 5 }, { t: 'y', w: 10 }], iv: [{ t: 'z', w: 1 }] } }] }));
const peer = b.config.forms.find(f => f.kind === 'peer' && f.items.length), sup = b.config.forms.find(f => f.kind === 'sup' && f.items.length);
ok(as('H01', 'evalAdd', { emps: ['S01'], fids: ['overall', peer.id, sup.id, YEAR_FORM.id], raters: ['HS1'] }));
ok(as('H01', 'roundStatus', { id: 'R2026', status: 'eval' }));

const A1 = { i: [90, 80], iii: [94, 75], iv: [90], sac: 80 };
const sub = (form, fid, ans) => as('HS1', 'answerSubmit', { form, emp: 'S01', fid, ans }), need = (n, r) => { assert.equal(r.ok, false); assert.match(r.err, new RegExp('ຂາດຄຳເຫັນ ' + n + ' ຂໍ້')); };
need(5, sub(1, '', { i: [74.9, 95], iii: [100, 0], iv: [94], sac: 60 }));                          // ຕ່ຳກວ່າ 75 ຫຼື 95 ຂຶ້ນໄປ
need(1, sub(1, '', Object.assign({}, A1, { sac: 60, cm: { 'sac.0': '  ' } })));                    // ຊ່ອງຫວ່າງ ບໍ່ນັບເປັນຄຳເຫັນ
need(3, sub(5, YEAR_FORM.id, { v: YEAR_FORM.items.map((_, i) => [1, 2, 3, 4, 5][i] || 3) }));
need(peer.items.length, sub(3, peer.id, { v: peer.items.map(() => 60) }));
ok(as('HS1', 'answerSubmit', { form: 1, emp: 'S01', ans: A1 }));                                  // ບໍ່ມີຄຳເຫັນ = ສົ່ງໄດ້
b = ok(as('H01', 'boot'));
const total = b.results.find(r => r.emp === 'S01').total;
assert.deepEqual(b.results.find(r => r.emp === 'S01').f1.cm, {});
ok(as('H01', 'answerReopen', { id: b.hr.answers.find(a => a.form === 1).id }));
const cm = { 'i.1': ' ດີ ', 'iii.0': 'x'.repeat(900), 'iv.0': 'ໄອວີ', 'sac.0': 'ເສຍສະຫຼະ', 'i.0': '   ', 'i.9': 'ເກີນ', evil: 'y' };
ok(as('HS1', 'answerSubmit', { form: 1, emp: 'S01', ans: Object.assign({ cm }, A1) }));
let r = ok(as('S01', 'boot')).results[0];
assert.deepEqual(r.f1.cm, { 'i.1': 'ດີ', 'iii.0': 'x'.repeat(500), 'iv.0': 'ໄອວີ', 'sac.0': 'ເສຍສະຫຼະ' });   // ຕັດຊ່ອງຫວ່າງ, ຈຳກັດ 500, ຖິ້ມຂໍ້ທີ່ບໍ່ມີ
assert.equal(r.total, total);

for (const [form, F, val] of [[2, sup, 90], [3, peer, 90], [5, YEAR_FORM, 4]])
  ok(as('HS1', 'answerSubmit', { form, emp: 'S01', fid: F.id, ans: { v: F.items.map(() => val), note: '', cm: { 'v.0': 'SECRET' + form, 'v.999': 'z' } } }));
b = ok(as('H01', 'boot'));
for (const f of [2, 3, 5]) assert.deepEqual(b.hr.answers.find(a => a.form === f).pv.cm, { 'v.0': 'SECRET' + f });
assert.deepEqual(b.results.find(x => x.emp === 'S01').year[0].cm, { 'v.0': 'SECRET5' });
assert.equal(b.results.find(x => x.emp === 'S01').yearOnly, false);                               // ມີຟອມລວມແລ້ວ → ຕາຕະລາງ KPI ຍັງສະແດງ
const mine = JSON.stringify(ok(as('S01', 'boot')));
assert.ok(mine.includes('SECRET5') && !mine.includes('SECRET3') && !mine.includes('SECRET2'));      // ເຈົ້າຕົວ: ບໍ່ເຫັນຄຳເຫັນຂອງເພື່ອນ/ຫົວໜ້າລາຍຟອມ
console.log('item comments: all passed');
