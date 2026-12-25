// Easy assignment: tick people + forms (several) + raters, then add (or remove) every combination at once.
const assert = require('node:assert/strict');
const { handleCm: handle } = require('./helpers.js');
const { memStore } = require('./helpers.js');
const store = memStore(); const tok = {};
for (const c of ['H01', 'S01']) tok[c] = handle({ a: 'login', code: c, pin: '1234' }, store).token;
const as = c => (a, x) => handle(Object.assign({ a, t: tok[c] }, x || {}), store);
const ok = r => { assert.equal(r.ok, true, r.err); return r; };
const bad = (r, re) => { assert.equal(r.ok, false, 'expected error'); if (re) assert.match(r.err, re); return r; };
const HR = as('H01'), rows = (emp, form) => store.raw().peers.filter(p => p.emp === emp && (p.form || 3) === form).map(p => p.by + ':' + p.fid).sort();

bad(as('S01')('evalAdd', { emps: ['S02'], fids: ['peer-spec'], raters: ['V01'] }), /ສິດ/);
bad(HR('evalAdd', { emps: [], fids: ['peer-spec'], raters: ['V01'] }), /ໃຫ້ຄົບ/);
// 2 people × 2 forms × 2 raters, all at once; the rater who is also a target is skipped for himself
ok(HR('evalAdd', { emps: ['S01', 'S02'], fids: ['peer-spec', 'peer-head_dept'], raters: ['V01', 'S01'] }));
assert.deepEqual(rows('S02', 3), ['S01:peer-head_dept', 'S01:peer-spec', 'V01:peer-head_dept', 'V01:peer-spec']);
assert.deepEqual(rows('S01', 3), ['V01:peer-head_dept', 'V01:peer-spec']);                              // S01 never rates himself
// additive: another call keeps what is there
ok(HR('evalAdd', { emps: ['S02'], fids: ['peer-spec'], raters: ['A01'] }));
assert.equal(rows('S02', 3).length, 5);
// mixed kinds in one go: supervisor-kind form lands in form 2, "overall" in form 1 (single rater)
ok(HR('evalAdd', { emps: ['S02'], fids: ['sup-senior', 'overall'], raters: ['HD1'] }));
assert.ok(rows('S02', 2).includes('HD1:sup-senior')); assert.deepEqual(rows('S02', 1), ['HD1:overall:SPEC']);
bad(HR('evalAdd', { emps: ['S02'], fids: ['overall'], raters: ['HD1', 'HD2'] }), /1 ຄົນ/);
ok(HR('evalAdd', { emps: ['S02'], fids: ['team-head_dept'], raters: ['V01'] }));                            // no org chart yet: any form can be handed out
bad(HR('evalAdd', { emps: ['P01'], fids: ['peer-spec'], raters: ['V01'] }), /ບໍ່ຖືກປະເມີນ/);
bad(HR('evalAdd', { emps: ['S02'], fids: ['nope'], raters: ['V01'] }), /ຟອມ/);
// remove only the ticked combination
ok(HR('evalAdd', { emps: ['S02'], fids: ['peer-spec'], raters: ['V01'], remove: true }));
assert.ok(!rows('S02', 3).includes('V01:peer-spec') && rows('S02', 3).includes('V01:peer-head_dept'));
// the KPI_<group>_2026 files are selectable by name; a file of another group is refused
{
  const st = memStore(), tk = handle({ a: 'login', code: 'H01', pin: '1234' }, st).token, hr = (a, x) => handle(Object.assign({ a, t: tk }, x || {}), st);
  ok(hr('evalAdd', { emps: ['S02'], fids: ['overall:SPEC'], raters: ['HD1'] }));
  const pr = (emp, f) => st.raw().peers.filter(p => p.emp === emp && p.form === f).map(p => p.by + ':' + p.fid);
  const grp = c => st.raw().staff.find(s => s.code === c).group;
  // several KPI files ticked: each person gets the file of their own group; a person whose group's file is not ticked → refused
  ok(hr('evalAdd', { emps: ['S02', 'HS1'], fids: ['overall:SPEC', 'overall:HEAD_SEC', 'team-head_sec'], raters: ['HD1'] }));
  assert.deepEqual(pr('S02', 1), ['HD1:overall:SPEC']); assert.deepEqual(pr('HS1', 1), ['HD1:overall:HEAD_SEC']);
  assert.ok(pr('S02', 4).includes('HD1:team-head_sec') && pr('HS1', 4).includes('HD1:team-head_sec'));   // team form goes to anyone ticked
  bad(hr('evalAdd', { emps: ['S02'], fids: ['overall:HEAD_SEC', 'overall:SENIOR'], raters: ['HD1'] }), /ຕິກໄຟລ໌ KPI ດຽວ/);
  // ONE KPI file ticked = that file (and its group) for everyone ticked → S02 moves to HEAD_SEC
  ok(hr('evalAdd', { emps: ['S02'], fids: ['overall:HEAD_SEC'], raters: ['HD1'] }));
  assert.equal(grp('S02'), 'HEAD_SEC'); assert.deepEqual(pr('S02', 1), ['HD1:overall:HEAD_SEC']);
  ok(hr('evalAdd', { emps: ['S02'], fids: ['overall:SPEC'], raters: ['HD1'] })); assert.equal(grp('S02'), 'SPEC');
  // a person whose KPI already exists this round keeps their group + own KPI file (no silent re-weighting, no refusal)
  st.raw().kpi.push({ round: 'R2026', emp: 'S02', status: 'draft', items: [] });
  ok(hr('evalAdd', { emps: ['S02'], fids: ['overall:HEAD_SEC'], raters: ['HD1'] })); assert.equal(grp('S02'), 'SPEC'); assert.deepEqual(pr('S02', 1), ['HD1:overall:SPEC']);
  st.raw().kpi.pop();
  const lib = ok(hr('boot')).boot.config;
  assert.equal(lib.forms.length, 14 + 1); assert.equal(lib.groups.HEAD_SEC.file, 'KPI_ຫົວໜ້າຂະແໜງ_2026');
  assert.ok(lib.forms.every(f => f.folder && f.name));                                                          // every file is named and has its folder
}

// ---- rater is told which form to fill; ONE rater can fill TWO forms about the same colleague; forms average by kind
{
  const st = memStore(), tk = {}; for (const c of ['H01', 'S01', 'S02', 'HS1']) tk[c] = handle({ a: 'login', code: c, pin: '1234' }, st).token;
  const A = c => (a, x) => handle(Object.assign({ a, t: tk[c] }, x || {}), st), hr = A('H01');
  const duty = (c, kind, emp) => ok(A(c)('boot')).boot.duties.filter(d => d.kind === kind && d.emp === emp);
  ok(hr('evalAdd', { emps: ['S02'], fids: ['peer-spec', 'peer-head_dept'], raters: ['S01'] }));
  assert.deepEqual(duty('S01', 'f3', 'S02').map(d => d.fid).sort(), ['peer-head_dept', 'peer-spec']);          // two duties, one per form
  ok(hr('roundStatus', { id: 'R2026', status: 'eval' }));
  bad(A('S01')('answerSubmit', { form: 3, emp: 'S02', ans: { v: Array(6).fill(100) } }), /ເລືອກຟອມ/);           // two forms → must say which
  ok(A('S01')('answerSubmit', { form: 3, emp: 'S02', fid: 'peer-spec', ans: { v: Array(6).fill(100) } }));
  bad(A('S01')('answerSubmit', { form: 3, emp: 'S02', fid: 'peer-spec', ans: { v: Array(6).fill(100) } }), /ແລ້ວ/);   // each form once
  bad(A('S01')('answerSubmit', { form: 3, emp: 'S02', fid: 'sup-spec', ans: { v: Array(8).fill(50) } }), /ສິດ/);       // not one of his forms
  ok(A('S01')('answerSubmit', { form: 3, emp: 'S02', fid: 'peer-head_dept', ans: { v: Array(6).fill(50) } }));
  ok(hr('roundStatus', { id: 'R2026', status: 'closed' }));
  const res = ok(hr('boot')).boot.results.find(r => r.emp === 'S02');
  assert.equal(res.parts.peer, 75); assert.equal(res.n.peer, 1);                                                // averaged; counted as one person
  // un-tick the default supervisor's form → only the added rater remains
  ok(hr('roundStatus', { id: 'R2026', status: 'eval' }));
  ok(hr('evalAdd', { emps: ['S02'], fids: ['sup-spec'], raters: ['HD1'] }));                                // another rater is added next to the supervisor
  ok(hr('evalAdd', { emps: ['S02'], fids: ['sup-spec'], raters: ['HS1'], remove: true }));
  assert.equal(duty('HS1', 'f2', 'S02').length, 0);                                                          // the supervisor's own form is gone; HD1 remains
  const ev = ok(hr('boot')).boot.hr.evals;
  assert.ok(ev.some(x => x.emp === 'S02' && x.by === 'S01' && x.form === 3 && x.fid === 'peer-head_dept'));
  // a form handed out in the open round can't be deleted
  const forms = ok(hr('boot')).boot.config.forms;
  bad(hr('configSave', { config: { forms: forms.filter(f => f.id !== 'peer-head_dept') } }), /ກຳລັງປະເມີນ/);
}

// ---- import (Excel/CSV rows): atomic, additive or replace
{
  const st = memStore(), tk = handle({ a: 'login', code: 'H01', pin: '1234' }, st).token, hr = (a, x) => handle(Object.assign({ a, t: tk }, x || {}), st);
  const rws = emp => st.raw().peers.filter(p => p.emp === emp && (p.form || 3) === 3).map(p => p.by + ':' + p.fid).sort();
  bad(hr('evalImport', { rows: [] }), /ບໍ່ມີຂໍ້ມູນ/);
  ok(hr('evalImport', { rows: [{ emp: 'S02', by: 'V01', fid: 'peer-spec' }, { emp: 'S02', by: 'V01', fid: 'peer-head_dept' }, { emp: 'S01', by: 'A01', fid: 'peer-spec' }] }));
  assert.deepEqual(rws('S02'), ['V01:peer-head_dept', 'V01:peer-spec']); assert.deepEqual(rws('S01'), ['A01:peer-spec']);      // two forms for one pair
  ok(hr('evalImport', { rows: [{ emp: 'S02', by: 'X01', fid: 'peer-spec' }] }));                                              // additive
  assert.equal(rws('S02').length, 3);
  ok(hr('evalImport', { rows: [{ emp: 'S02', by: 'X01', fid: 'peer-spec' }], replace: true }));                              // replace for this person+kind
  assert.deepEqual(rws('S02'), ['X01:peer-spec']); assert.deepEqual(rws('S01'), ['A01:peer-spec']);                          // others untouched
  // one bad row = nothing saved
  bad(hr('evalImport', { rows: [{ emp: 'S01', by: 'V02', fid: 'peer-spec' }, { emp: 'NOPE', by: 'V02', fid: 'peer-spec' }] }), /ແຖວ 2/);
  assert.deepEqual(rws('S01'), ['A01:peer-spec']);
  bad(hr('evalImport', { rows: [{ emp: 'S01', by: 'S01', fid: 'peer-spec' }] }), /ຕົນເອງ/);
  bad(hr('evalImport', { rows: [{ emp: 'S01', by: 'V01', fid: 'zzz' }] }), /ບໍ່ພົບຟອມ/);
  bad(hr('evalImport', { rows: [{ emp: 'S01', by: 'V01', fid: 'overall:HEAD_SEC' }, { emp: 'S01', by: 'V02', fid: 'overall:SPEC' }] }), /KPI ດຽວ/);
  ok(hr('evalImport', { rows: [{ emp: 'S01', by: 'V01', fid: 'overall:HEAD_SEC' }, { emp: 'S01', by: 'V01', fid: 'team-head_sec' }] }));
  assert.equal(st.raw().staff.find(s => s.code === 'S01').group, 'HEAD_SEC');                                      // the KPI file sets the group
  ok(hr('evalImport', { rows: [{ emp: 'S01', by: 'HD1', fid: 'overall:SPEC' }] }));
  assert.deepEqual(st.raw().peers.filter(p => p.emp === 'S01' && p.form === 1).map(p => p.by + ':' + p.fid), ['HD1:overall:SPEC']);
}
// ---- only HR's assignments count: no supervisor defaults; old auto-split peer rows (no form id) are ignored
{
  const st = memStore(); st.raw().peers = [{ round: 'R2026', emp: 'S01', by: 'V01', form: 3 }];   // a legacy auto-split row
  const tk = {}; for (const c of ['H01', 'HS1', 'V01']) tk[c] = handle({ a: 'login', code: c, pin: '1234' }, st).token;
  const A = c => (a, x) => handle(Object.assign({ a, t: tk[c] }, x || {}), st);
  assert.deepEqual(ok(A('HS1')('boot')).boot.duties, []);                 // S01's supervisor, but HR assigned nothing → no work, no KPI to set
  assert.deepEqual(ok(A('V01')('boot')).boot.duties, []);
  ok(A('H01')('evalAdd', { emps: ['S01'], fids: ['peer-spec'], raters: ['V01'] }));
  assert.deepEqual(ok(A('V01')('boot')).boot.duties.map(d => d.kind + ':' + d.emp + ':' + d.fid), ['f3:S01:peer-spec']);
}
// ---- form 1 rater can be swapped in one step; refused while the old rater's form 1 is submitted
{
  const st = memStore(), tk = handle({ a: 'login', code: 'H01', pin: '1234' }, st).token, hr = (a, x) => handle(Object.assign({ a, t: tk }, x || {}), st);
  const f1 = () => st.raw().peers.filter(p => p.emp === 'S02' && p.form === 1).map(p => p.by);
  ok(hr('evalAdd', { emps: ['S02'], fids: ['overall:SPEC'], raters: ['HD1'] })); assert.deepEqual(f1(), ['HD1']);
  ok(hr('evalAdd', { emps: ['S02'], fids: ['overall:SPEC'], raters: ['S03'] })); assert.deepEqual(f1(), ['S03']);      // replaced, not added
  st.raw().answers.push({ id: 'a1', round: 'R2026', form: 1, emp: 'S02', by: 'S03', status: 'sub', at: 1, ans: {} });
  bad(hr('evalAdd', { emps: ['S02'], fids: ['overall:SPEC'], raters: ['HD1'] }), /ສົ່ງຟອມປະເມີນລວມແລ້ວ/); assert.deepEqual(f1(), ['S03']);
  ok(hr('evalAdd', { emps: ['S02'], fids: ['overall:SPEC'], raters: ['S03'] }));                                     // same rater again: fine
  st.raw().answers[st.raw().answers.length - 1].status = 'open';                                                      // HR reopened it
  ok(hr('evalAdd', { emps: ['S02'], fids: ['overall:SPEC'], raters: ['HD1'] })); assert.deepEqual(f1(), ['HD1']);
}
// ---- one save, different forms per person (plan): S03 rates S01 with form 1 + sup form, S02 with the peer form only
{
  const st = memStore(), tk = handle({ a: 'login', code: 'H01', pin: '1234' }, st).token, hr = (a, x) => handle(Object.assign({ a, t: tk }, x || {}), st);
  const by = (emp, f) => st.raw().peers.filter(p => p.emp === emp && p.form === f && p.by === 'S03').map(p => p.fid);
  ok(hr('evalAdd', { raters: ['S03'], plan: [{ emp: 'S01', fids: ['overall:SPEC', 'sup-spec'] }, { emp: 'S02', fids: ['peer-spec'] }, { emp: 'V01', fids: [] }] }));
  assert.deepEqual(by('S01', 1), ['overall:SPEC']); assert.deepEqual(by('S01', 2), ['sup-spec']); assert.deepEqual(by('S01', 3), []);
  assert.deepEqual(by('S02', 3), ['peer-spec']); assert.deepEqual(by('S02', 1), []); assert.deepEqual(by('S02', 2), []);
  bad(hr('evalAdd', { raters: ['S03'], plan: [{ emp: 'S01', fids: [] }] }), /ໃຫ້ຄົບ/);
  bad(hr('evalAdd', { raters: ['S03'], plan: [{ emp: 'S01', fids: ['peer-spec'] }, { emp: 'S01', fids: ['sup-spec'] }] }), /ຊ້ຳ/);
  bad(hr('evalAdd', { raters: ['S03'], plan: [{ emp: 'S02', fids: ['peer-spec'] }, { emp: 'P01', fids: ['peer-spec'] }] }), /ບໍ່ຖືກປະເມີນ/);   // all-or-nothing
  ok(hr('evalAdd', { raters: ['S03'], remove: true, plan: [{ emp: 'S01', fids: ['sup-spec'] }, { emp: 'S02', fids: ['peer-spec'] }] }));
  assert.deepEqual(by('S01', 2), []); assert.deepEqual(by('S02', 3), []); assert.deepEqual(by('S01', 1), ['overall:SPEC']);
}
console.log('easy: all passed');

// Person with an uploaded KPI keeps own group + own KPI file even when another group's KPI file is ticked (owner 2026-12-21)
{
  const st2 = memStore(), t2 = handle({ a: 'login', code: 'H01', pin: '1234' }, st2).token, H = (a, x) => handle(Object.assign({ a, t: t2 }, x || {}), st2);
  ok(H('kpiUpload', { list: [{ emp: 'S02', items: [{ t: 'x', w: 75 }] }] }));
  ok(H('evalAdd', { emps: ['S02', 'S03'], fids: ['overall:HEAD_SEC', 'peer-spec'], raters: ['HS1'] }));
  const s2 = st2.raw().staff.find(s => s.code === 'S02');
  assert.equal(s2.group, 'SPEC');   // not moved
  assert.ok(st2.raw().peers.some(p => p.emp === 'S02' && p.by === 'HS1' && p.fid === 'overall:SPEC'));
  assert.equal(st2.raw().staff.find(s => s.code === 'S03').group, 'HEAD_SEC');   // no KPI → old rule: moved to ticked file's group
}
console.log('easy ok');
