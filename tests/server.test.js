const assert = require('node:assert/strict');
const { handleCm: handle } = require('./helpers.js');
const { memStore } = require('./helpers.js');

const store = memStore();
const tok = {};
const as = code => (a, extra) => handle(Object.assign({ a, t: tok[code] }, extra || {}), store);
const ok = r => { assert.equal(r.ok, true, r.err); return r; };
const bad = (r, re) => { assert.equal(r.ok, false, 'expected error'); if (re) assert.match(r.err, re); return r; };
const login = (code, pin = '1234') => handle({ a: 'login', code, pin }, store);
const fives = n => Array(n).fill(5);

// --- login ---
bad(handle({ a: 'boot' }, store));
for (let i = 0; i < 5; i++) bad(login('S01', '0000'));
bad(login('S01'), /15 ນາທີ/);
store.tick(16 * 60e3);
for (const c of ['P01', 'D01', 'HD1', 'HD2', 'H01', 'HS1', 'S01', 'S02', 'S03', 'V01', 'V02', 'A01', 'X01']) {
  const r = ok(login(c.toLowerCase())); tok[c] = r.token;
  assert.ok(!JSON.stringify(r.boot.staff).includes('"pin"'), 'pin leaked');
}
const P = as('P01'), D = as('D01'), HD1 = as('HD1'), HD2 = as('HD2'), HR = as('H01'), HS1 = as('HS1'),
  S01 = as('S01'), S02 = as('S02'), S03 = as('S03'), V01 = as('V01');

// --- KPI: HR uploads each person's file (section I) → ready at once; heads don't set KPI any more ---
const up = (emp, items) => HR('kpiUpload', { list: [{ emp, items }] });
for (const a of ['kpiSave', 'kpiSubmit', 'kpiUnlock', 'kpiHr', 'kpiAck', 'kpiAppr', 'kpiPres']) bad(HS1(a, { emp: 'S01' }), /ບໍ່ຮູ້ຈັກ/);
bad(HS1('kpiUpload', { list: [{ emp: 'S01', items: [{ t: 'x', target: '', w: 75 }] }] }), /ສິດ/);
bad(up('S01', [{ t: 'ປິດບັນຊີ', target: 'ວັນທີ 5', w: 50 }, { t: 'ລາຍງານ', target: '', w: 20 }]), /75/);   // SPEC needs I = 75
bad(HR('kpiUpload', { list: [{ emp: 'S01', items: [{ t: 'a', w: 75 }] }, { emp: 'S02', items: [{ t: 'b', w: 10 }] }] }), /S|ນ້ຳໜັກ/);
assert.equal(store.raw().kpi.length, 0);                          // one bad file → nothing saved
ok(up('S01', [{ t: 'ປິດບັນຊີ', target: 'ວັນທີ 5', w: 50 }, { t: 'ລາຍງານ', target: '', w: 25 }]));
assert.equal(store.raw().kpi.find(k => k.emp === 'S01').status, 'ok');
assert.equal(ok(S01('boot')).boot.kpi.length, 1);                 // the employee sees their KPI
assert.ok(!ok(HS1('boot')).boot.duties.some(d => /^kpi/.test(d.kind)));   // no "set KPI" task for heads
ok(HR('kpiUpload', { list: [{ emp: 'HS1', items: [{ t: 'ໜ້າທີ່', target: '', w: 65 }] }, { emp: 'S03', items: [{ t: 'ໜ້າທີ່', target: '', w: 70 }] }] }));
ok(up('V01', [{ t: 'ຂັບລົດປອດໄພ', target: '0 ອຸບັດຕິເຫດ', w: 80 }]));
ok(up('V01', [{ t: 'ຂັບລົດປອດໄພ', target: '0 ອຸບັດຕິເຫດ', w: 70 }, { t: 'ຮັກສາລົດ', target: '', w: 10 }]));   // re-upload replaces
assert.equal(store.raw().kpi.find(k => k.emp === 'V01').items.length, 2);

// a KPI left half-way in the old review chain counts as approved
{
  const s2 = memStore(), t = handle({ a: 'login', code: 'H01', pin: '1234' }, s2).token;
  s2.raw().kpi.push({ id: 'k1', round: 'R2026', emp: 'S02', items: [{ t: 'x', target: '', w: 75 }], status: 'appr', hist: [] });
  ok(handle({ a: 'boot', t }, s2));
  assert.equal(s2.raw().kpi.find(k => k.id === 'k1').status, 'ok');
}

// --- peers ---
bad(S02('evalAdd', { emps: ['S01'], fids: ['peer-spec'], raters: ['V01'] }), /ສິດ/);
ok(HR('evalAdd', { emps: ['S01'], fids: ['peer-spec'], raters: ['V01', 'A01'] }));
ok(HR('evalAdd', { emps: ['HS1'], fids: ['peer-head_sec'], raters: ['X01'] }));

// --- answers ---
const pc = (n, p) => Array(n).fill(p);
const f1S01 = { i: [90, 80], iii: pc(5, 80), iv: pc(3, 100), sac: 100, str: 'ຂະຫຍັນ', imp: '', cmt: '' };
bad(HS1('answerSubmit', { form: 1, emp: 'S01', ans: f1S01 }), /ປະເມີນ/);   // round still setup
bad(S01('roundStatus', { id: 'R2026', status: 'eval' }), /ສິດ/);
ok(HR('roundStatus', { id: 'R2026', status: 'eval' }));
bad(HS1('answerSubmit', { form: 1, emp: 'S02', ans: f1S01 }), /KPI/);       // S02 has no KPI uploaded
bad(HS1('answerSubmit', { form: 1, emp: 'S01', ans: Object.assign({}, f1S01, { iii: [80, 80] }) }));
bad(HS1('answerSubmit', { form: 1, emp: 'S01', ans: Object.assign({}, f1S01, { i: [101, 80] }) }));
bad(HS1('answerSubmit', { form: 1, emp: 'S01', ans: Object.assign({}, f1S01, { sac: undefined }) }));   // sacrifice % is required
bad(HS1('answerSubmit', { form: 1, emp: 'S01', ans: Object.assign({}, f1S01, { iii: pc(5, 120) }) }));
ok(HS1('answerSubmit', { form: 1, emp: 'S01', ans: f1S01 }));
bad(HS1('answerSubmit', { form: 1, emp: 'S01', ans: f1S01 }), /ແລ້ວ/);       // double submit
assert.equal(store.raw().answers.filter(a => a.form === 1 && a.emp === 'S01').length, 1);
ok(HS1('answerSubmit', { form: 2, emp: 'S01', ans: { v: pc(8, 80) } }));
assert.equal(store.raw().answers.find(a => a.form === 2 && a.emp === 'S01').ans.f, 'sup-spec');   // the group's chosen form is recorded with its weights
assert.equal(store.raw().answers.find(a => a.form === 2 && a.emp === 'S01').ans.w.length, 8);
bad(S02('answerSubmit', { form: 3, emp: 'S01', ans: { v: pc(6, 100) } }), /ສິດ/);  // not assigned
ok(V01('answerSubmit', { form: 3, emp: 'S01', ans: { v: pc(6, 60) } }));
bad(S01('answerSubmit', { form: 4, emp: 'HS1', ans: { v: [60, 60, 60] } }));     // wrong length
ok(S01('answerSubmit', { form: 4, emp: 'HS1', ans: { v: pc(7, 60) } }));
bad(HS1('answerSubmit', { form: 4, emp: 'S03', ans: { v: pc(7, 100) } }), /ສິດ/); // S03 is not HS1's supervisor
// HEAD_SEC HS1: sup HD2 fills f1/f2
ok(HD2('answerSubmit', { form: 1, emp: 'HS1', ans: { i: [100], iii: pc(6, 100), iv: pc(3, 100), sac: 100 } }));
ok(HD2('answerSubmit', { form: 2, emp: 'HS1', ans: { v: pc(8, 100) } }));

// anonymity: S01 never receives others' f3/f4 rows
{
  const b = ok(S01('boot')).boot;
  assert.ok(b.answersMine.every(a => a.by === 'S01'));
  assert.deepEqual(b.results.map(r => r.emp), ['S01']);  // own score is visible right away (provisional)
  assert.ok(!ok(HD2('boot')).boot.results.some(r => r.emp === 'HS1'));   // a supervisor sees subordinates only after publishing
}

// per-form total score: evaluator sees own (answersMine.sc), HR sees every form's (hr.answers.sc + fid), others don't
{
  const mine = ok(HS1('boot')).boot.answersMine;
  assert.equal(mine.find(a => a.form === 2 && a.emp === 'S01').sc, 80);   // 8 items all 80%
  assert.ok(mine.find(a => a.form === 1 && a.emp === 'S01').sc > 80);      // I+III+IV share, 0..100
  const hr = ok(HR('boot')).boot.hr.answers;
  assert.equal(hr.find(a => a.form === 3 && a.emp === 'S01' && a.by === 'V01').sc, 60);
  assert.equal(hr.find(a => a.form === 3 && a.emp === 'S01' && a.by === 'V01').fid, 'peer-spec');
  assert.equal(ok(HS1('boot')).boot.hr, null);                              // evaluator never gets other people's scores
}

// --- supervisor change mid-round: forms come only from HR's assignments, so nobody's duties move ---
ok(HR('staffSave', { row: Object.assign({}, store.raw().staff.find(s => s.code === 'S02'), { sup: 'HD2' }) }));
assert.ok(!ok(HD2('boot')).boot.duties.some(d => d.kind === 'f2' && d.emp === 'S02'));
assert.ok(ok(HS1('boot')).boot.duties.some(d => d.kind === 'f2' && d.emp === 'S02'));
bad(HR('staffSave', { row: Object.assign({}, store.raw().staff.find(s => s.code === 'HD2'), { sup: 'S02' }) }), /ວົງ/); // cycle
bad(HR('staffSave', { row: Object.assign({}, store.raw().staff.find(s => s.code === 'H01'), { roles: [] }) }), /HR/); // last HR

// --- close + publish ---
ok(HR('roundStatus', { id: 'R2026', status: 'closed' }));
{
  const hr = ok(HR('boot')).boot.results.find(r => r.emp === 'S01');
  assert.equal(hr.total, 85.6); assert.equal(hr.grade, 'B');
  assert.equal(hr.parts.peer, 60);
  assert.deepEqual(ok(S01('boot')).boot.results.map(r => r.emp), ['S01']);
  assert.ok(store.raw().results.some(r => r.emp === 'S01' && r.total === 85.6));
}
ok(HR('roundStatus', { id: 'R2026', status: 'published' }));
{
  const mine = ok(S01('boot')).boot.results;
  assert.equal(mine.length, 1); assert.equal(mine[0].emp, 'S01');
  assert.equal(mine[0].parts.peer, 60);                                           // 1 peer answered → shown
  const sup = ok(HD2('boot')).boot.results.find(r => r.emp === 'HS1');
  assert.notEqual(sup.parts.sub, null);                                           // 1 sub answered → shown
  assert.ok(!ok(HD2('boot')).boot.results.some(r => r.emp === 'S01'));            // not a direct sub
}
ok(HR('roundCreate', { name: 'ປີ 2027', copyKpi: true }));
bad(HR('roundCreate', { name: 'ຊ້ຳ' }), /ເປີດ/);
{
  const b = ok(HS1('boot')).boot;
  assert.equal(b.round.name, 'ປີ 2027');
  const k = store.raw().kpi.find(k => k.round === b.round.id && k.emp === 'S01');
  assert.equal(k.status, 'ok'); assert.equal(k.items.length, 2);         // copied KPI is ready to use
}
// batch PIN (atomic: one bad item → nothing saved)
bad(HR('setPin', { list: [{ code: 'S02', pin: '5555' }, { code: 'S03', pin: '12' }] }), /PIN/);
bad(login('S02', '5555'));
ok(HR('setPin', { list: [{ code: 'S02', pin: '5555' }, { code: 'S03', pin: '666666' }] }));
ok(login('S02', '5555')); ok(login('S03', '666666'));
ok(as('S01')('logout'));
bad(S01('boot'));
console.log('server: all passed');
