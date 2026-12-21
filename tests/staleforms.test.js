// answers of forms that no longer exist / are no longer assigned are not counted and not shown
const assert = require('node:assert/strict');
const { handle } = require('../src/server.js');
const { memStore } = require('./helpers.js');
const store = memStore(); const tok = {};
for (const c of ['H01', 'S01']) tok[c] = handle({ a: 'login', code: c, pin: '1234' }, store).token;
const HR = (a, x) => handle(Object.assign({ a, t: tok.H01 }, x || {}), store);
const ok = r => { assert.equal(r.ok, true, r.err); return r; };
const B0 = ok(HR('boot')).boot, e = B0.staff.find(s => s.code === 'S01'), g = B0.config.groups[e.group];
ok(HR('kpiUpload', { list: [{ emp: 'S01', items: [{ t: 'a', target: '', w: g.w[0] }] }] }));
ok(HR('roundStatus', { id: 'R2026', status: 'eval' }));
const rid = B0.round.id, raw = store.raw();
// a form-2 and form-4 answer for S01 whose form is not assigned to anyone (e.g. the form was deleted)
raw.answers.push({ id: 'x2', round: rid, form: 2, emp: 'S01', by: 'ZZ', status: 'sub', at: 1, ans: { f: 'gone', v: [100], w: [1] } },
  { id: 'x4', round: rid, form: 4, emp: 'S01', by: 'ZZ', status: 'sub', at: 1, ans: { f: 'gone', v: [100], w: [1] } });
const b = ok(HR('boot')).boot, r = b.results.find(x => x.emp === 'S01');
assert.equal(r.parts.sup, null);                                     // stale form-2 answer ignored
assert.equal(r.parts.sub, null);
assert.ok(!b.hr.answers.some(a => a.id === 'x2' || a.id === 'x4'));  // and hidden from HR's list
assert.equal(b.hr.progress.find(p => p.emp === 'S01').f2, false);
console.log('staleforms: all passed');
// HR can purge them (only users with the progress right); live answers stay
assert.equal(b.hr.stale, 2);
assert.equal(handle({ a: 'answersPurge', t: tok.S01 }, store).ok, false);
ok(HR('answersPurge'));
assert.equal(store.raw().answers.filter(a => a.id === 'x2' || a.id === 'x4').length, 0);
assert.equal(ok(HR('boot')).boot.hr.stale, 0);
console.log('staleforms purge: passed');
