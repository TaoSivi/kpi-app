// The owner's scenario: a section head with NO supervisor is evaluated by a board member (no KPI group) with three forms,
// and by his staff with the team form. Raters must see their duties even before the round is opened.
const assert = require('node:assert/strict');
const { handle } = require('../src/server.js');
const { memStore } = require('./helpers.js');
const store = memStore(); const tok = {};
for (const c of ['H01', 'P01', 'S01', 'S02']) tok[c] = handle({ a: 'login', code: c, pin: '1234' }, store).token;
const as = c => (a, x) => handle(Object.assign({ a, t: tok[c] }, x || {}), store);
const ok = r => { assert.equal(r.ok, true, r.err); return r; };
const HR = as('H01');
store.raw().staff.find(s => s.code === 'HS1').sup = '';              // section head, no supervisor
ok(HR('peerCountSet', { n: 0 }));
// P01 (president, no KPI group) gives: overall + supervisor form + the "general" peer form; S01 and S02 give the team form
ok(HR('evalAdd', { emps: ['HS1'], fids: ['overall', 'sup-head_sec', 'peer-spec'], raters: ['P01'] }));
ok(HR('evalAdd', { emps: ['HS1'], fids: ['team-head_sec'], raters: ['S01', 'S02'] }));
const kinds = c => ok(as(c)('boot')).boot.duties.filter(d => d.emp === 'HS1').map(d => d.kind + (d.fid ? ':' + d.fid : '') + (d.soon ? ':soon' : '')).sort();
// round is still in setup: the rater already SEES what he must do (marked "soon"), and owns the KPI
assert.deepEqual(kinds('P01'), ['f1:soon', 'f2:sup-head_sec:soon', 'f3:peer-spec:soon', 'kpiSet']);
assert.deepEqual(kinds('S01'), ['f4:team-head_sec:soon']);
bad = r => { assert.equal(r.ok, false); return r; };
bad(as('S01')('answerSubmit', { form: 4, emp: 'HS1', fid: 'team-head_sec', ans: { v: Array(7).fill(80) } }));      // can't submit before the round opens
ok(HR('roundStatus', { id: 'R2026', status: 'eval' }));
assert.deepEqual(kinds('S01'), ['f4:team-head_sec']);                                                          // no longer "soon"
assert.deepEqual(kinds('P01'), ['f1', 'f2:sup-head_sec', 'f3:peer-spec', 'kpiSet']);
ok(as('S01')('answerSubmit', { form: 4, emp: 'HS1', fid: 'team-head_sec', ans: { v: Array(7).fill(80) } }));
ok(as('P01')('answerSubmit', { form: 2, emp: 'HS1', fid: 'sup-head_sec', ans: { v: Array(8).fill(90) } }));
ok(as('P01')('answerSubmit', { form: 3, emp: 'HS1', fid: 'peer-spec', ans: { v: Array(6).fill(70) } }));
const res = ok(HR('boot')).boot.results.find(r => r.emp === 'HS1');
assert.equal(res.parts.sup, 90); assert.equal(res.parts.peer, 70); assert.equal(res.parts.sub, 80);        // each form lands in its own II line
console.log('setup-duties: all passed');
