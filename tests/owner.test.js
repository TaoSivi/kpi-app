// HR can pick the overall evaluator (KPI setter + form 1) for anyone, with no supervisor set at all.
const assert = require('node:assert/strict');
const { handle } = require('../src/server.js');
const { memStore } = require('./helpers.js');
const store = memStore(); const tok = {};
for (const c of ['H01', 'S01', 'S02', 'V01', 'HD1']) tok[c] = handle({ a: 'login', code: c, pin: '1234' }, store).token;
const as = c => (a, x) => handle(Object.assign({ a, t: tok[c] }, x || {}), store);
const ok = r => { assert.equal(r.ok, true, r.err); return r; };
const bad = (r, re) => { assert.equal(r.ok, false, 'expected error'); if (re) assert.match(r.err, re); return r; };
const HR = as('H01'), staff = c => store.raw().staff.find(s => s.code === c);

// V01 has no supervisor at all
staff('V01').sup = '';
assert.equal(ok(HR('boot')).boot.hr.progress.find(p => p.emp === 'V01').noSup, true);          // HR sees who still needs an evaluator
bad(as('S01')('kpiSave', { emp: 'V01', items: [{ t: 'x', w: 80 }] }), /ສິດ/);                    // nobody may set his KPI yet
// HR picks S01 as V01's overall evaluator (pseudo-form "overall")
ok(HR('evalSet', { mode: 'emp', who: 'V01', fid: 'overall', others: ['S01'] }));
const b = ok(HR('boot')).boot;
assert.equal(b.hr.progress.find(p => p.emp === 'V01').noSup, false);
assert.equal(b.staff.find(s => s.code === 'V01').own, 'S01');
assert.ok(b.hr.evals.some(e => e.emp === 'V01' && e.by === 'S01' && e.form === 1 && e.fid === 'overall:SERVICE'));
// S01 now owns V01's KPI: sees the duty, sets and submits it
assert.ok(ok(as('S01')('boot')).boot.duties.some(d => d.kind === 'kpiSet' && d.emp === 'V01'));
ok(as('S01')('kpiSave', { emp: 'V01', items: [{ t: 'ວຽກຫຼັກ', target: '', w: 80 }] }));
ok(as('S01')('kpiSubmit', { emp: 'V01' }));
bad(as('S02')('kpiSave', { emp: 'V01', items: [{ t: 'x', w: 80 }] }), /ສິດ/);                    // others still can't
// rater mode: HD1 takes S02 as well; form 1 is one evaluator per person (replaces S02's supervisor)
ok(HR('evalSet', { mode: 'rater', who: 'HD1', fid: 'overall', others: ['S02'] }));
assert.equal(ok(HR('boot')).boot.staff.find(s => s.code === 'S02').own, 'HD1');
bad(HR('evalSet', { mode: 'emp', who: 'S02', fid: 'overall', others: ['HD1', 'S01'] }), /1 ຄົນ/);
bad(HR('evalSet', { mode: 'emp', who: 'S02', fid: 'overall', others: ['S02'] }), /ຕົນເອງ/);
// un-ticking goes back to the supervisor (S02's own is HS1)
ok(HR('evalSet', { mode: 'rater', who: 'HD1', fid: 'overall', others: [] }));
assert.equal(ok(HR('boot')).boot.staff.find(s => s.code === 'S02').own, 'HS1');
console.log('owner: all passed');
