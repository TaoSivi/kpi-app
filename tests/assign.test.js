// Admin picks who evaluates whom, per form. Default = org structure (①② supervisor, ④ direct subordinates).
const assert = require('node:assert/strict');
const { handle } = require('../src/server.js');
const { memStore } = require('./helpers.js');

const store = memStore();
const tok = {};
const as = c => (a, x) => handle(Object.assign({ a, t: tok[c] }, x || {}), store);
const ok = r => { assert.equal(r.ok, true, r.err); return r; };
const bad = (r, re) => { assert.equal(r.ok, false, 'expected error'); if (re) assert.match(r.err, re); return r; };
for (const c of ['P01', 'D01', 'HD1', 'HD2', 'H01', 'HS1', 'S01', 'S02', 'S03', 'V01']) tok[c] = ok(handle({ a: 'login', code: c, pin: '1234' }, store)).token;
const HR = as('H01'), S01 = as('S01'), S02 = as('S02'), HS1 = as('HS1'), D01 = as('D01');
const entry = (c, emp) => ok(as(c)('boot')).boot.hr.assign.find(a => a.emp === emp);
const duty = (c, kind, emp) => ok(as(c)('boot')).boot.duties.find(d => d.kind === kind && d.emp === emp);
ok(HR('peerCountSet', { n: 0 }));                        // no auto peers: this test picks them by hand
ok(HR('roundStatus', { id: 'R2026', status: 'eval' }));

// 1) defaults come from the structure
{
  const a = entry('H01', 'S01');
  assert.deepEqual(a.f[1], ['HS1']); assert.deepEqual(a.f[2], ['HS1']); assert.deepEqual(a.f[3], []); assert.deepEqual(a.f[4], []);
  assert.deepEqual(a.custom, { 1: false, 2: false, 3: false, 4: false });
  assert.deepEqual(entry('H01', 'HS1').f[4].sort(), ['S01', 'S02']);          // HEAD_SEC: direct subordinates
  assert.ok(duty('HS1', 'f2', 'S01') && !duty('D01', 'f2', 'S01'));
  assert.ok(duty('S01', 'f4', 'HS1') && duty('S02', 'f4', 'HS1'));
}

// 2) only people with the "peers" permission can assign
bad(S01('assignSet', { emp: 'S02', form: 2, by: ['D01'] }), /ສິດ/);

// 3) change who fills form ② (single evaluator) → duty moves, old supervisor can no longer submit
ok(HR('assignSet', { emp: 'S01', form: 2, by: ['D01'] }));
assert.deepEqual(entry('H01', 'S01').f[2], ['D01']); assert.equal(entry('H01', 'S01').custom[2], true);
assert.ok(duty('D01', 'f2', 'S01') && !duty('HS1', 'f2', 'S01'));
assert.ok(duty('HS1', 'f1', 'S01'));                                           // form ① untouched
const f2 = { q: [4, 4, 4, 4, 4], s: [5, 5] };
bad(HS1('answerSubmit', { form: 2, emp: 'S01', ans: f2 }), /ສິດ/);
ok(D01('answerSubmit', { form: 2, emp: 'S01', ans: f2 }));

// 4) form ① can be moved too (blocked until the KPI is approved, like before)
ok(HR('assignSet', { emp: 'S01', form: 1, by: ['HD2'] }));
assert.equal(duty('HD2', 'f1', 'S01').blocked, true);
assert.ok(!duty('HS1', 'f1', 'S01'));

// 5) validation
bad(HR('assignSet', { emp: 'S01', form: 2, by: ['HD1', 'HD2'] }), /1 ຄົນ/);       // one evaluator only for ①②
bad(HR('assignSet', { emp: 'S01', form: 2, by: ['S01'] }), /ຕົນເອງ/);
bad(HR('assignSet', { emp: 'S01', form: 2, by: ['NOPE'] }), /ບໍ່ພົບ/);
bad(HR('assignSet', { emp: 'S01', form: 4, by: ['S02'] }), /ບໍ່ມີຟອມ/);          // SPEC has no "subordinates evaluate" form
bad(HR('assignSet', { emp: 'S01', form: 9, by: [] }), /ບໍ່ຮູ້ຈັກ/);
bad(HR('assignSet', { emp: 'P01', form: 2, by: ['D01'] }), /ບໍ່ພົບຜູ້ຖືກ/);      // president isn't evaluated
// all-or-nothing: one bad item in a list saves nothing
bad(HR('assignSet', { list: [{ emp: 'S02', form: 2, by: ['D01'] }, { emp: 'S02', form: 2, by: ['S02'] }] }));
assert.deepEqual(entry('H01', 'S02').f[2], ['HS1']);

// 6) form ④: pick which subordinates evaluate the leader
ok(HR('assignSet', { emp: 'HS1', form: 4, by: ['S01'] }));
assert.deepEqual(entry('H01', 'HS1').f[4], ['S01']);
assert.ok(duty('S01', 'f4', 'HS1') && !duty('S02', 'f4', 'HS1'));
assert.equal(ok(HR('boot')).boot.hr.progress.find(p => p.emp === 'HS1').f4.of, 1);

// 7) form ③ via assignSet keeps the peer rules (no supervisor / subordinate / self)
bad(HR('assignSet', { emp: 'S01', form: 3, by: ['HS1'] }), /ຫົວໜ້າ/);
ok(HR('assignSet', { emp: 'S01', form: 3, by: ['V01', 'S03'] }));
assert.deepEqual(entry('H01', 'S01').f[3].sort(), ['S03', 'V01']);
assert.ok(duty('V01', 'f3', 'S01'));
// ③ rows are not mixed up with other forms' rows
assert.deepEqual(ok(HR('boot')).boot.hr.peers.filter(p => p.emp === 'S01').map(p => p.by).sort(), ['S03', 'V01']);
ok(HR('peerSet', { emp: 'S01', peers: ['V01'] }));
assert.deepEqual(entry('H01', 'S01').f[2], ['D01']);                            // peerSet didn't wipe the ② pick

// 8) reset to the structure default with an empty list
ok(HR('assignSet', { list: [{ emp: 'S01', form: 1, by: [] }, { emp: 'S01', form: 2, by: [] }, { emp: 'HS1', form: 4, by: [] }] }));
{
  const a = entry('H01', 'S01');
  assert.deepEqual(a.f[1], ['HS1']); assert.deepEqual(a.f[2], ['HS1']); assert.equal(a.custom[1] || a.custom[2], false);
  assert.deepEqual(entry('H01', 'HS1').f[4].sort(), ['S01', 'S02']);
}
console.log('assign: all passed');
