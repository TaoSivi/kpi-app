// Free assignment: pick a form, then "this rater evaluates these people" or "this person is evaluated by these raters".
const assert = require('node:assert/strict');
const { handle } = require('../src/server.js');
const { memStore } = require('./helpers.js');
const store = memStore(); const tok = {};
for (const c of ['H01', 'S01', 'S02', 'S03', 'HS1', 'HD1', 'V01']) tok[c] = handle({ a: 'login', code: c, pin: '1234' }, store).token;
const as = c => (a, x) => handle(Object.assign({ a, t: tok[c] }, x || {}), store);
const ok = r => { assert.equal(r.ok, true, r.err); return r; };
const bad = (r, re) => { assert.equal(r.ok, false, 'expected error'); if (re) assert.match(r.err, re); return r; };
const HR = as('H01'), rows = (emp, form) => store.raw().peers.filter(p => p.emp === emp && (p.form || 3) === form).map(p => p.by + ':' + (p.fid || '-')).sort();
const duty = (c, kind, emp) => ok(as(c)('boot')).boot.duties.find(d => d.kind === kind && d.emp === emp);

bad(as('S01')('evalSet', { mode: 'rater', who: 'S01', fid: 'peer-spec', others: ['S02'] }), /ສິດ/);
ok(HR('peerCountSet', { n: 0 }));
ok(HR('roundStatus', { id: 'R2026', status: 'eval' }));

// rater → people: S01 evaluates S02 and S03 with ANY peer form (even a supervisor/subordinate-free rule doesn't apply)
ok(HR('evalSet', { mode: 'rater', who: 'S01', fid: 'peer-head_dept', others: ['S02', 'S03'] }));
assert.deepEqual(rows('S02', 3), ['S01:peer-head_dept']); assert.deepEqual(rows('S03', 3), ['S01:peer-head_dept']);
assert.equal(duty('S01', 'f3', 'S02').fid, 'peer-head_dept');                                          // the rater is told which form to fill
ok(as('S01')('answerSubmit', { form: 3, emp: 'S02', ans: { v: Array(6).fill(90) } }));
assert.equal(store.raw().answers.find(a => a.emp === 'S02' && a.form === 3).ans.f, 'peer-head_dept');
// un-tick S03 → S01 no longer evaluates S03 with that form; S02 stays
ok(HR('evalSet', { mode: 'rater', who: 'S01', fid: 'peer-head_dept', others: ['S02'] }));
assert.deepEqual(rows('S03', 3), []); assert.deepEqual(rows('S02', 3), ['S01:peer-head_dept']);

// person → raters: S03 is evaluated (as a peer form) by S01 with peer-spec and by S02 with peer-head_dept — two raters, two forms
ok(HR('evalSet', { mode: 'emp', who: 'S03', fid: 'peer-spec', others: ['S01'] }));
ok(HR('evalSet', { mode: 'emp', who: 'S03', fid: 'peer-head_dept', others: ['S02'] }));
assert.deepEqual(rows('S03', 3), ['S01:peer-spec', 'S02:peer-head_dept']);                              // the second call kept the first rater/form
// a supervisor can be a "peer" here — free choice
ok(HR('evalSet', { mode: 'emp', who: 'S02', fid: 'peer-spec', others: ['HS1'] }));
assert.ok(rows('S02', 3).includes('HS1:peer-spec'));

// supervisor-kind form: adds HD1 next to the default supervisor; the default can be un-ticked; both forms are kept per rater
ok(HR('evalSet', { mode: 'rater', who: 'HD1', fid: 'sup-senior', others: ['S01'] }));
assert.deepEqual(rows('S01', 2), ['HD1:sup-senior', 'HS1:sup-spec']);
assert.equal(duty('HD1', 'f2', 'S01').fid, 'sup-senior'); assert.equal(duty('HS1', 'f2', 'S01').fid, 'sup-spec');
ok(HR('evalSet', { mode: 'emp', who: 'S01', fid: 'sup-spec', others: [] }));                           // un-tick the default supervisor
assert.deepEqual(rows('S01', 2), ['HD1:sup-senior']); assert.equal(duty('HS1', 'f2', 'S01'), undefined);

// ONE person can fill TWO (or more) forms about the same colleague
ok(HR('evalSet', { mode: 'rater', who: 'S01', fid: 'peer-head_dept', others: ['S02', 'S03'] }));        // S01 already rates S03 with peer-spec (set above)
assert.deepEqual(rows('S03', 3), ['S01:peer-head_dept', 'S01:peer-spec', 'S02:peer-head_dept']);
{
  const two = ok(as('S01')('boot')).boot.duties.filter(d => d.kind === 'f3' && d.emp === 'S03').map(d => d.fid).sort();
  assert.deepEqual(two, ['peer-head_dept', 'peer-spec']);
  bad(as('S01')('answerSubmit', { form: 3, emp: 'S03', ans: { v: Array(6).fill(100) } }), /ເລືອກຟອມ/);   // two forms → must say which
  ok(as('S01')('answerSubmit', { form: 3, emp: 'S03', fid: 'peer-spec', ans: { v: Array(6).fill(100) } }));
  bad(as('S01')('answerSubmit', { form: 3, emp: 'S03', fid: 'peer-spec', ans: { v: Array(6).fill(100) } }), /ແລ້ວ/);   // each form once
  ok(as('S01')('answerSubmit', { form: 3, emp: 'S03', fid: 'peer-head_dept', ans: { v: Array(6).fill(50) } }));
  bad(as('S01')('answerSubmit', { form: 3, emp: 'S03', fid: 'sup-spec', ans: { v: Array(8).fill(50) } }), /ສິດ/);   // not one of his forms
  const done = ok(as('S01')('boot')).boot.duties.filter(d => d.kind === 'f3' && d.emp === 'S03');
  assert.ok(done.length === 2 && done.every(d => d.done));
  ok(HR('roundStatus', { id: 'R2026', status: 'closed' }));
  const res = ok(HR('boot')).boot.results.find(r => r.emp === 'S03');
  assert.equal(res.parts.peer, 75); assert.equal(res.n.peer, 1);                                         // the two forms are averaged; counted as one person
  ok(HR('roundStatus', { id: 'R2026', status: 'eval' }));
}
// team-kind form needs a leader group; self never allowed; bad ids rejected
bad(HR('evalSet', { mode: 'emp', who: 'S01', fid: 'team-head_sec', others: ['S02'] }), /ລູກນ້ອງ/);
ok(HR('evalSet', { mode: 'emp', who: 'HS1', fid: 'team-head_sec', others: ['S01', 'S02'] }));
assert.deepEqual(rows('HS1', 4), ['S01:team-head_sec', 'S02:team-head_sec']);
bad(HR('evalSet', { mode: 'emp', who: 'S01', fid: 'peer-spec', others: ['S01'] }), /ຕົນເອງ/);
bad(HR('evalSet', { mode: 'emp', who: 'S01', fid: 'nope', others: ['S02'] }), /ຟອມ/);
bad(HR('evalSet', { mode: 'rater', who: 'S01', fid: 'peer-spec', others: ['P01'] }), /ບໍ່ຖືກປະເມີນ/);
// a form that is handed out in the open round cannot be deleted
bad(HR('configSave', { config: { forms: store.raw().config.forms.filter(f => f.id !== 'peer-head_dept') } }), /ກຳລັງປະເມີນ/);   // config is locked while evaluating
// HR sees the effective pairs
const ev = ok(HR('boot')).boot.hr.evals;
assert.ok(ev.some(x => x.emp === 'S03' && x.by === 'S02' && x.form === 3 && x.fid === 'peer-head_dept'));
assert.ok(ev.some(x => x.emp === 'S01' && x.by === 'HD1' && x.form === 2 && x.fid === 'sup-senior'));
// before the round opens, a form that has been handed to someone still can't be deleted
{
  const st = memStore(), tk = handle({ a: 'login', code: 'H01', pin: '1234' }, st).token, hr = (a, x) => handle(Object.assign({ a, t: tk }, x || {}), st);
  ok(hr('evalSet', { mode: 'emp', who: 'S03', fid: 'peer-head_dept', others: ['S01'] }));
  const forms = ok(hr('boot')).boot.config.forms;
  bad(hr('configSave', { config: { forms: forms.filter(f => f.id !== 'peer-head_dept') } }), /ມອບໝາຍໃຫ້ຄົນ/);
}
console.log('free: all passed');
