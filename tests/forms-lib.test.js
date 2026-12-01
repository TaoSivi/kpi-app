// Form library: HR adds / deletes forms and ticks which one each group uses; answers follow the chosen form and its weights.
const assert = require('node:assert/strict');
const { handle } = require('../src/server.js');
const { memStore } = require('./helpers.js');
const store = memStore(); const tok = {};
for (const c of ['H01', 'S01', 'HS1', 'V01']) tok[c] = handle({ a: 'login', code: c, pin: '1234' }, store).token;
const as = c => (a, x) => handle(Object.assign({ a, t: tok[c] }, x || {}), store);
const ok = r => { assert.equal(r.ok, true, r.err); return r; };
const bad = (r, re) => { assert.equal(r.ok, false, 'expected error'); if (re) assert.match(r.err, re); return r; };
const HR = as('H01'), cfgOf = () => ok(HR('boot')).boot.config;

bad(as('S01')('configSave', { config: { forms: [] } }), /ສິດ/);
// add a 2-item peer form with uneven weights and give it to SPEC
const mine = { id: 'peer-mini', name: 'ເພື່ອນ (ສັ້ນ)', kind: 'peer', items: [{ t: 'ຂໍ້ 1', u: '%', tg: '≥ 80%', w: 3 }, { t: 'ຂໍ້ 2', u: '%', tg: '', w: 1 }] };
ok(HR('configSave', { config: { forms: cfgOf().forms.concat(mine) } }));
assert.equal(cfgOf().forms.length, 13);
bad(HR('configSave', { config: { groups: { SPEC: { fs: { sup: 'peer-mini', peer: 'peer-spec' } } } } }));        // wrong kind
ok(HR('configSave', { config: { groups: { SPEC: { fs: { sup: 'sup-spec', peer: 'peer-mini' } } } } }));
assert.equal(cfgOf().groups.SPEC.fs.peer, 'peer-mini');
// validation: bad weights / empty items / unknown kind are refused and nothing is saved
bad(HR('configSave', { config: { forms: cfgOf().forms.concat({ id: 'x', name: 'x', kind: 'peer', items: [{ t: 'a', w: 0 }] }) } }), /ນ້ຳໜັກ/);
bad(HR('configSave', { config: { forms: cfgOf().forms.concat({ id: 'x', name: 'x', kind: 'peer', items: [] }) } }));
bad(HR('configSave', { config: { forms: cfgOf().forms.concat({ id: 'x', name: 'x', kind: 'zzz', items: [{ t: 'a', w: 1 }] }) } }), /ປະເພດ/);
assert.equal(cfgOf().forms.length, 13);
// a form that a group still uses cannot be deleted; an unused one can
bad(HR('configSave', { config: { forms: cfgOf().forms.filter(f => f.id !== 'peer-mini') } }), /ເພື່ອນຮ່ວມງານປະເມີນ/);
const mini = k => ({ fs: Object.assign({}, cfgOf().groups[k].fs, { peer: 'peer-mini' }) });
bad(HR('configSave', { config: { forms: cfgOf().forms.filter(f => f.id !== 'peer-spec') } }), /ເພື່ອນຮ່ວມງານປະເມີນ/);   // still used by other groups
ok(HR('configSave', { config: { groups: { SENIOR: mini('SENIOR'), SERVICE: mini('SERVICE'), HEAD_SEC: mini('HEAD_SEC'), AUDIT: mini('AUDIT'), SECRET: mini('SECRET') } } }));
ok(HR('configSave', { config: { forms: cfgOf().forms.filter(f => f.id !== 'peer-spec') } }));
assert.equal(cfgOf().forms.length, 12);

// answers follow the chosen form + its weights: peer V01 gives [100, 0] on weights 3:1 → 75
ok(HR('peerCountSet', { n: 0 }));
ok(HR('evalAdd', { emps: ['S01'], fids: ['peer-mini'], raters: ['V01'] }));
ok(HR('roundStatus', { id: 'R2026', status: 'eval' }));
bad(as('V01')('answerSubmit', { form: 3, emp: 'S01', ans: { v: [100, 0, 0, 0, 0, 0] } }));              // old length no longer fits
ok(as('V01')('answerSubmit', { form: 3, emp: 'S01', ans: { v: [100, 0] } }));
const a = store.raw().answers.find(x => x.form === 3 && x.emp === 'S01').ans;
assert.equal(a.f, 'peer-mini'); assert.deepEqual(a.w, [3, 1]);
bad(HR('configSave', { config: { orgName: 'x' } }), /ກຳລັງປະເມີນ/);                                      // locked while evaluating
ok(HR('roundStatus', { id: 'R2026', status: 'closed' }));
assert.equal(ok(HR('boot')).boot.results.find(r => r.emp === 'S01').parts.peer, 75);

// a config saved before the library existed is replaced by the defaults, keeping the company name
{
  const s2 = memStore(); s2.raw().config = { orgName: 'ບໍລິສັດທົດສອບ', peerCount: 3, groups: {}, questions: {} };
  const t = handle({ a: 'login', code: 'H01', pin: '1234' }, s2).token;
  const c = handle({ a: 'boot', t }, s2).boot.config;
  assert.equal(c.orgName, 'ບໍລິສັດທົດສອບ'); assert.equal(c.peerCount, 3); assert.equal(c.forms.length, 12);
}
console.log('forms-lib: all passed');
