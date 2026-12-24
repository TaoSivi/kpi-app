// HR "ເລີ່ມຮອບນີ້ໃໝ່": wipes this round's assignments, answers and KPI; optional forms back to the KPI 2026 defaults
const assert = require('node:assert/strict');
const { handle } = require('../src/server.js');
const { memStore } = require('./helpers.js');
const SC = require('../src/scoring.js');
const st = memStore(), tk = handle({ a: 'login', code: 'H01', pin: '1234' }, st).token, hr = (a, x) => handle(Object.assign({ a, t: tk }, x || {}), st);
const ok = r => assert.equal(r.ok, true, r.err), raw = () => st.raw();
const rid = hr('boot').boot.round.id, name = hr('boot').boot.round.name;
ok(hr('evalAdd', { emps: ['S01'], fids: ['overall:SPEC', 'peer-spec'], raters: ['S03'] }));
ok(hr('kpiUpload', { list: [{ emp: 'S01', items: [{ t: 'x', w: 75 }], file: 'KPI_my file_2026' }] }));
assert.equal(raw().kpi[0].hist[0].msg, 'KPI_my file_2026');   // uploaded file name kept → shown in easy-assign list
{ const c = hr('boot').boot.config; c.forms[0].name = 'edited'; ok(hr('configSave', { config: { forms: c.forms } })); assert.equal(hr('boot').boot.config.forms[0].name, 'edited'); }
raw().answers.push({ id: 'a1', round: rid, form: 1, emp: 'S01', by: 'S03', status: 'sub', at: 1, ans: {} });
raw().answers.push({ id: 'a2', round: 'old', form: 1, emp: 'S01', by: 'S03', status: 'sub', at: 1, ans: {} });
assert.match(hr('roundReset', { confirm: 'wrong' }).err, /ພິມຊື່ຮອບ/);
assert.equal(raw().peers.filter(p => p.round === rid).length > 0, true);          // nothing deleted on a bad confirm
ok(hr('roundReset', { confirm: name, forms: true }));
assert.equal(raw().peers.filter(p => p.round === rid).length, 0);
assert.equal(raw().kpi.filter(k => k.round === rid).length, 0);
assert.deepEqual(raw().answers.map(a => a.id), ['a2']);                           // other rounds untouched
assert.deepEqual(hr('boot').boot.config.forms.map(f => f.name), SC.DEFAULT_CONFIG.forms.concat(SC.YEAR_FORM).map(f => f.name));
assert.equal(raw().staff.length > 5, true);
assert.match(handle({ a: 'roundReset', t: handle({ a: 'login', code: 'S01', pin: '1234' }, st).token, confirm: name }, st).err, /ສິດ/);
console.log('reset: all passed');
