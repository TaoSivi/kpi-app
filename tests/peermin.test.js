// A person needs >= peerMin (default 3, HR can change) distinct peer raters, or the peer part is left out of II.
// The rated person sees how many have rated (count only); HR sees the peer average per person.
const assert = require('node:assert/strict');
const { handle } = require('../src/server.js');
const { memStore, clone } = require('./helpers.js');
const SC = require('../src/scoring.js');
const store = memStore(); store.raw().config = clone(SC.DEFAULT_CONFIG);   // real default: peerMin unset = 3
const tok = {};
for (const c of ['H01', 'S01', 'S02', 'HS1', 'V01', 'HD1']) tok[c] = handle({ a: 'login', code: c, pin: '1234' }, store).token;
const as = c => (a, x) => handle(Object.assign({ a, t: tok[c] }, x || {}), store);
const ok = r => { assert.equal(r.ok, true, r.err); return r; };
const HR = as('H01');
const fid = ok(as('V01')('boot')).boot.pick.fid;
ok(HR('roundStatus', { id: 'R2026', status: 'eval' }));
const items = ok(as('V01')('boot')).boot.config.forms.find(f => f.id === fid).items.length;
const rate = (by, emp, pct) => { ok(as(by)('pickSet', { emps: [emp] })); ok(as(by)('answerSubmit', { form: 3, emp, fid, ans: { v: Array(items).fill(pct) } })); };
const mine = () => ok(as('S01')('boot')).boot;

assert.deepEqual(mine().pick.got, { n: 0, min: 3 });
rate('V01', 'S01', 80); rate('HS1', 'S01', 60);
assert.deepEqual(mine().pick.got, { n: 2, min: 3 });
let r = ok(HR('boot')).boot.results.find(x => x.emp === 'S01');
assert.equal(r.peerAvg, 70); assert.equal(r.peerShort, true); assert.equal(r.parts.peer, null);   // average shown to HR, but not counted
rate('HD1', 'S01', 100);
r = ok(HR('boot')).boot.results.find(x => x.emp === 'S01');
assert.equal(r.peerAvg, 80); assert.equal(r.peerShort, false); assert.equal(r.parts.peer, 80);      // 3rd rater → counted
assert.deepEqual(mine().pick.got, { n: 3, min: 3 });
// HR sees who rated whom and each rater's item scores; the rated person never does
const hrB = ok(HR('boot')).boot, pa = hrB.hr.answers.filter(x => x.form === 3 && x.emp === 'S01');
assert.equal(pa.length, 3); assert.ok(pa.every(x => x.pv && x.pv.v.length === items));
assert.ok(!hrB.hr.answers.some(x => x.form === 1 && x.pv));
assert.deepEqual(hrB.hr.evals.filter(p => p.form === 3 && p.emp === 'S01').map(p => p.by).sort(), ['HD1', 'HS1', 'V01']);
assert.ok(!ok(as('S01')('boot')).boot.hr);

// HR changes the minimum (only while not evaluating)
ok(HR('roundStatus', { id: 'R2026', status: 'setup' }));
assert.equal(HR('configSave', { config: { peerMin: 0 } }).ok, false);
ok(HR('configSave', { config: { peerMin: 5 } }));
assert.equal(ok(HR('boot')).boot.config.peerMin, 5);
assert.equal(ok(HR('boot')).boot.results.find(x => x.emp === 'S01').peerShort, true);
console.log('peermin: all passed');
// the browser/Apps Script bundle has no require(): every SC.* helper the server uses must be in its fallback object
const fb = require('fs').readFileSync(require('path').join(__dirname, '../src/server.js'), 'utf8').match(/: \{ (DEFAULT_CONFIG[^}]*) \};/)[1].split(/,\s*/);
for (const m of new Set(require('fs').readFileSync(require('path').join(__dirname, '../src/server.js'), 'utf8').match(/\bSC\.\w+/g))) assert.ok(fb.includes(m.slice(3)), 'missing in SC fallback: ' + m);
console.log('peermin: SC fallback ok');
