// ຟອມປະຈຳປີ (form 5): 1–5, ຜົນແຍກ, ບໍ່ກະທົບ KPI, ບໍ່ຖືກບັນທຶກໃນ config
const assert = require('node:assert/strict');
const { handleCm: handle } = require('./helpers.js');
const { yearLv, yearPlus, yearMean, YEAR_FORM } = require('../src/scoring.js');
const { memStore } = require('./helpers.js');
const store = memStore(), tok = {};
for (const c of ['H01', 'HS1', 'S01', 'S02', 'V01']) tok[c] = handle({ a: 'login', code: c, pin: '1234' }, store).token;
const as = (c, a, x) => handle(Object.assign({ a, t: tok[c] }, x || {}), store), ok = r => { assert.equal(r.ok, true, r.err); return r.boot; };
const F = YEAR_FORM.id, v4 = Array(21).fill(4), sub = (c, v) => as(c, 'answerSubmit', { form: 5, emp: 'S01', fid: F, ans: { v, note: 'n' } });

assert.equal(YEAR_FORM.items.length, 21);
assert.deepEqual([5, 4.5, 4.49, 3.5, 2.5, 1.5, 1.49, 1].map(yearLv).map(x => x[0]).join(''), '55443211');   // ເກນ Excel

// ຄະແນນເພື່ອນ = ຂໍ້ທີ 22
const v88 = Array(21).fill(4).fill(5, 0, 4);
assert.deepEqual(yearPlus(v88, null), { pt: null, sum: 88, max: 105, avg: 4.19 });
assert.deepEqual(yearPlus(v88, 100), { pt: 5, sum: 93, max: 110, avg: 4.23 });
assert.deepEqual(yearPlus(v88, 60), { pt: 3, sum: 91, max: 110, avg: 4.14 });
assert.deepEqual(yearPlus(v88, 82.7), { pt: 4.14, sum: 92.14, max: 110, avg: 4.19 });
assert.equal(yearPlus(v88, 0).avg, 4);   // 0% ≠ ບໍ່ມີ

assert.deepEqual(yearPlus(yearMean([v88, Array(21).fill(3), v88]), 100), { pt: 5, sum: 84.67, max: 110, avg: 3.85 });   // (88+63+88)/3 + 5

let b = ok(as('H01', 'boot'));
assert.equal(b.config.forms.filter(f => f.id === F).length, 1);
// ບັນທຶກຄັງຟອມ: ຟອມປະຈຳປີ ບໍ່ຫາຍ, ບໍ່ຊ້ຳ, ບໍ່ຖືກເກັບໃນ config
b = ok(as('H01', 'configSave', { config: { forms: b.config.forms } }));
assert.equal(b.config.forms.filter(f => f.id === F).length, 1);
assert.ok(b.config.forms.find(f => f.id === F).items[0].g);
assert.ok(!store.raw().config.forms.some(f => f.kind === 'year'));

ok(as('H01', 'evalAdd', { emps: ['S01'], fids: [F], raters: ['HS1'] }));
ok(as('H01', 'roundStatus', { id: 'R2026', status: 'eval' }));
assert.deepEqual(ok(as('HS1', 'boot')).duties.filter(d => d.kind === 'f5').map(d => [d.emp, d.fid, d.done]), [['S01', F, false]]);
assert.equal(sub('S02', v4).ok, false);                                                       // ບໍ່ໄດ້ມອບໝາຍ
for (const bad of [v4.slice(1), v4.map((x, i) => (i ? x : 0)), v4.map((x, i) => (i ? x : 6)), v4.map((x, i) => (i ? x : 3.5)), v4.map(() => null)]) assert.equal(sub('HS1', bad).ok, false);
const before = ok(as('H01', 'boot')).results.find(r => r.emp === 'S01');
ok(sub('HS1', v4.map((x, i) => (i < 11 ? 5 : x))));                                           // 11×5 + 10×4 = 95 → 4.52
b = ok(as('H01', 'boot'));
const r = b.results.find(x => x.emp === 'S01');
assert.equal(r.yearOnly, true);                                                                // ບໍ່ມີຟອມລວມ → ເຊື່ອງຕາຕະລາງ KPI
assert.equal(b.results.find(x => x.emp === 'S02').yearOnly, false);
assert.equal(r.year.length, 1); assert.equal(r.year[0].sc, 4.52); assert.equal(yearLv(r.year[0].sc), '5 - ດີເລີດ');
assert.deepEqual([r.total, r.II, r.parts], [before.total, before.II, before.parts]);           // KPI ບໍ່ປ່ຽນ
assert.deepEqual(b.hr.progress.find(p => p.emp === 'S01').f5, { done: 1, of: 1 });
assert.equal(ok(as('S01', 'boot')).results[0].year[0].sc, 4.52);                               // ເຈົ້າຕົວເຫັນຜົນ ຄືກັບ KPI
assert.ok(!ok(as('S02', 'boot')).results.some(x => x.emp === 'S01'));                          // ຄົນອື່ນບໍ່ເຫັນ
// ຄະແນນເພື່ອນ: HR ໃສ່ໃຫ້ຄົນຟອມປະຈຳປີ ເຖິງບໍ່ມີ KPI; ຄົນບໍ່ມີທັງສອງ = ບໍ່ໄດ້; ບໍ່ປ່ຽນຄະແນນອື່ນ ແລະ ບໍ່ກາຍເປັນ KPI
const res = (c, e) => ok(as(c, 'boot')).results.find(x => x.emp === e), nKpi = b.kpi.length, had = b.kpi.some(k => k.emp === 'S01');
ok(as('H01', 'peerSet', { emp: 'S01', v: 88 }));
assert.deepEqual([res('H01', 'S01').peerHR, res('S01', 'S01').peerHR, res('H01', 'S01').year[0].sc, res('H01', 'S01').total], [88, 88, 4.52, before.total]);
assert.equal(ok(as('H01', 'boot')).kpi.length, nKpi);
assert.equal(had, false);
assert.equal(store.raw().kpi.filter(k => k.emp === 'S01').length, 1);
for (const v of [-1, 101, 'x']) assert.equal(as('H01', 'peerSet', { emp: 'S01', v }).ok, false);
assert.equal(as('HS1', 'peerSet', { emp: 'S01', v: 50 }).ok, false);
assert.equal(as('H01', 'peerSet', { emp: 'S02', v: 50 }).ok, false);
ok(as('H01', 'peerSet', { emp: 'S01', v: '' })); assert.equal(res('H01', 'S01').peerHR, null);
ok(as('H01', 'peerSet', { emp: 'S01', v: 77 })); assert.equal(store.raw().kpi.filter(k => k.emp === 'S01').length, 1);
// ສົ່ງແລ້ວ = ລັອກ; ເປີດຄືນໄດ້ແຕ່ HR (ຜູ້ປະເມີນເອງ ບໍ່ໄດ້); ຄະແນນເກົ່າຍັງຢູ່ໃຫ້ແກ້
const aid = b.hr.answers.find(a => a.form === 5).id;
assert.equal(sub('HS1', v4).ok, false);
assert.equal(as('HS1', 'answerReopen', { id: aid }).ok, false);
ok(as('H01', 'answerReopen', { id: aid }));
assert.equal(ok(as('HS1', 'boot')).answersMine.find(a => a.form === 5).ans.v.length, 21);
ok(sub('HS1', v4));
ok(as('H01', 'evalAdd', { emps: ['S01'], fids: [F], raters: ['HS1'], remove: true }));
assert.equal(ok(as('H01', 'boot')).results.find(x => x.emp === 'S01').year.length, 0);
// ຄົນໜຶ່ງມີຜູ້ປະເມີນໄດ້ 1 ຄົນ: ເລືອກ 2 ບໍ່ໄດ້; ຄົນໃໝ່ແທນຄົນທີ່ຍັງບໍ່ສົ່ງ; ສົ່ງແລ້ວ ແທນບໍ່ໄດ້ (ມອບໝາຍ ແລະ ນຳເຂົ້າ)
const add = (raters, q) => as('H01', 'evalAdd', { emps: ['S01'], fids: [F], raters, ...q }), imp = (bys, replace) => as('H01', 'evalImport', { rows: bys.map(by => ({ emp: 'S01', by, fid: F })), replace });
const by5 = () => ok(as('H01', 'boot')).hr.evals.filter(p => p.emp === 'S01' && p.form === 5).map(p => p.by);
assert.match(add(['HS1', 'S02']).err, /1 ຄົນ/); assert.match(imp(['HS1', 'S02']).err, /1 ຄົນ/); assert.deepEqual(by5(), []);
ok(add(['S02'])); ok(add(['V01'])); assert.deepEqual(by5(), ['V01']);
ok(imp(['S02'])); assert.deepEqual(by5(), ['S02']);
ok(add(['HS1', 'S01'])); assert.deepEqual(by5(), ['HS1']);                                    // ຕົນເອງຖືກຂ້າມ; ຄຳຕອບເກົ່າຂອງ HS1 (ສົ່ງແລ້ວ) ນັບຄືນ
for (const r of [add(['S02']), imp(['S02']), imp(['S02'], true)]) assert.match(r.err, /ສົ່ງ/);
store.raw().peers.push({ round: 'R2026', emp: 'S01', by: 'S02', form: 5, fid: F });            // ຂໍ້ມູນເກົ່າມີ 2 ຄົນ
const f5 = c => ok(as(c, 'boot')).duties.filter(d => d.kind === 'f5' && d.emp === 'S01').length;
assert.deepEqual(by5(), ['HS1']); assert.equal(f5('S02'), 0); assert.equal(sub('S02', v4).ok, false);   // ຄົນທີ 2 ບໍ່ເຫັນວຽກ ແລະ ສົ່ງບໍ່ໄດ້
ok(add(['HS1'], { remove: true })); assert.deepEqual(by5(), []);
ok(add(['V01'])); store.raw().peers.push({ round: 'R2026', emp: 'S01', by: 'S02', form: 5, fid: F });
assert.deepEqual([f5('V01'), f5('S02'), sub('S02', v4).ok], [1, 0, false]); ok(sub('V01', v4));          // ຍັງບໍ່ມີໃຜສົ່ງ: ຄົນທຳອິດເທົ່ານັ້ນ
console.log('year form: all passed');
