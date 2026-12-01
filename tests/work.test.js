// HR sets the org structure: pick a head → tick the staff under him. Un-ticking removes them. Loops are refused.
const assert = require('node:assert/strict');
const { handle } = require('../src/server.js');
const { memStore } = require('./helpers.js');
const store = memStore(); const tok = {};
for (const c of ['H01', 'S01']) tok[c] = handle({ a: 'login', code: c, pin: '1234' }, store).token;
const as = c => (a, x) => handle(Object.assign({ a, t: tok[c] }, x || {}), store);
const ok = r => { assert.equal(r.ok, true, r.err); return r; };
const bad = (r, re) => { assert.equal(r.ok, false, 'expected error'); if (re) assert.match(r.err, re); return r; };
const HR = as('H01'), staff = c => store.raw().staff.find(s => s.code === c);

bad(as('S01')('workHead', { head: 'HD1', emps: ['S03'] }), /ສິດ/);
ok(HR('workHead', { head: 'HD1', emps: ['S03', 'V01'] }));
assert.equal(staff('S03').sup, 'HD1'); assert.equal(staff('V01').sup, 'HD1'); assert.equal(staff('S02').sup, 'HS1');   // others untouched
bad(HR('workHead', { head: 'NOPE', emps: ['S03'] }), /ຫົວໜ້າ/);
bad(HR('workHead', { head: 'HD1', emps: ['HD1'] }), /ຕົນເອງ/);
bad(HR('workHead', { head: 'S03', emps: ['HD1'] }), /ວົງ/);                                              // HD1 → S03 → HD1 would be a loop
assert.equal(staff('S03').sup, 'HD1');                                                                      // a failed call changes nothing
ok(HR('workHead', { head: 'HD1', emps: ['V01'] }));                                                       // un-tick S03
assert.equal(staff('S03').sup, ''); assert.equal(staff('V01').sup, 'HD1');
console.log('work: all passed');
