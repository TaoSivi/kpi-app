// HR workflow: pick a head → tick the staff he evaluates → pick the form; or pick staff who evaluate a head → pick the form.
const assert = require('node:assert/strict');
const { handle } = require('../src/server.js');
const { memStore } = require('./helpers.js');
const store = memStore(); const tok = {};
for (const c of ['H01', 'S01', 'HD1', 'HS1']) tok[c] = handle({ a: 'login', code: c, pin: '1234' }, store).token;
const as = c => (a, x) => handle(Object.assign({ a, t: tok[c] }, x || {}), store);
const ok = r => { assert.equal(r.ok, true, r.err); return r; };
const bad = (r, re) => { assert.equal(r.ok, false, 'expected error'); if (re) assert.match(r.err, re); return r; };
const HR = as('H01'), staff = c => store.raw().staff.find(s => s.code === c), pf = () => (store.raw().config || {}).pf || {};
const v8 = Array(8).fill(80), v7 = Array(7).fill(70);

bad(as('S01')('workHead', { head: 'HD1', emps: ['S03'] }), /ສິດ/);
ok(HR('peerCountSet', { n: 0 }));
ok(HR('roundStatus', { id: 'R2026', status: 'eval' }));

// 1) head → staff → form
ok(HR('workHead', { head: 'HD1', emps: ['S03', 'V01'], fid: 'sup-senior' }));
assert.equal(staff('S03').sup, 'HD1'); assert.equal(staff('V01').sup, 'HD1'); assert.equal(staff('S02').sup, 'HS1');   // others untouched
assert.deepEqual(pf().S03, { sup: 'sup-senior' });
ok(as('HD1')('answerSubmit', { form: 2, emp: 'S03', ans: { v: v8 } }));
assert.equal(store.raw().answers.find(a => a.emp === 'S03' && a.form === 2).ans.f, 'sup-senior');     // the form HR picked, not the group's default
bad(HR('workHead', { head: 'HD1', emps: ['S03'], fid: 'peer-spec' }), /ປະເພດ/);
bad(HR('workHead', { head: 'NOPE', emps: ['S03'] }), /ຫົວໜ້າ/);
bad(HR('workHead', { head: 'HD1', emps: ['HD1'] }), /ຕົນເອງ/);
bad(HR('workHead', { head: 'S03', emps: ['HD1'] }), /ວົງ/);                                              // HD1 → S03 → HD1 would be a loop
assert.equal(staff('S03').sup, 'HD1');                                                                      // failed call changed nothing
// un-ticking removes him from the head's team; empty form = back to the group's form
ok(HR('workHead', { head: 'HD1', emps: ['V01'], fid: '' }));
assert.equal(staff('S03').sup, ''); assert.equal(staff('V01').sup, 'HD1'); assert.equal(pf().V01, undefined);

console.log('work: all passed');
