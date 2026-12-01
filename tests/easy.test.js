// Easy assignment: tick people + forms (several) + raters, then add (or remove) every combination at once.
const assert = require('node:assert/strict');
const { handle } = require('../src/server.js');
const { memStore } = require('./helpers.js');
const store = memStore(); const tok = {};
for (const c of ['H01', 'S01']) tok[c] = handle({ a: 'login', code: c, pin: '1234' }, store).token;
const as = c => (a, x) => handle(Object.assign({ a, t: tok[c] }, x || {}), store);
const ok = r => { assert.equal(r.ok, true, r.err); return r; };
const bad = (r, re) => { assert.equal(r.ok, false, 'expected error'); if (re) assert.match(r.err, re); return r; };
const HR = as('H01'), rows = (emp, form) => store.raw().peers.filter(p => p.emp === emp && (p.form || 3) === form).map(p => p.by + ':' + p.fid).sort();
ok(HR('peerCountSet', { n: 0 }));

bad(as('S01')('evalAdd', { emps: ['S02'], fids: ['peer-std'], raters: ['V01'] }), /ສິດ/);
bad(HR('evalAdd', { emps: [], fids: ['peer-std'], raters: ['V01'] }), /ໃຫ້ຄົບ/);
// 2 people × 2 forms × 2 raters, all at once; the rater who is also a target is skipped for himself
ok(HR('evalAdd', { emps: ['S01', 'S02'], fids: ['peer-std', 'peer-headdept'], raters: ['V01', 'S01'] }));
assert.deepEqual(rows('S02', 3), ['S01:peer-headdept', 'S01:peer-std', 'V01:peer-headdept', 'V01:peer-std']);
assert.deepEqual(rows('S01', 3), ['V01:peer-headdept', 'V01:peer-std']);                              // S01 never rates himself
// additive: another call keeps what is there
ok(HR('evalAdd', { emps: ['S02'], fids: ['peer-std'], raters: ['A01'] }));
assert.equal(rows('S02', 3).length, 5);
// mixed kinds in one go: supervisor-kind form lands in form 2, "overall" in form 1 (single rater)
ok(HR('evalAdd', { emps: ['S02'], fids: ['sup-senior', 'overall'], raters: ['HD1'] }));
assert.ok(rows('S02', 2).includes('HD1:sup-senior')); assert.deepEqual(rows('S02', 1), ['HD1:overall']);
bad(HR('evalAdd', { emps: ['S02'], fids: ['overall'], raters: ['HD1', 'HD2'] }), /1 ຄົນ/);
bad(HR('evalAdd', { emps: ['S02'], fids: ['team-head'], raters: ['V01'] }), /ລູກນ້ອງ/);              // SPEC has no team part
bad(HR('evalAdd', { emps: ['P01'], fids: ['peer-std'], raters: ['V01'] }), /ບໍ່ຖືກປະເມີນ/);
bad(HR('evalAdd', { emps: ['S02'], fids: ['nope'], raters: ['V01'] }), /ຟອມ/);
// remove only the ticked combination
ok(HR('evalAdd', { emps: ['S02'], fids: ['peer-std'], raters: ['V01'], remove: true }));
assert.ok(!rows('S02', 3).includes('V01:peer-std') && rows('S02', 3).includes('V01:peer-headdept'));
console.log('easy: all passed');
