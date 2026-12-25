// II/III/IV come from each person's own KPI file (kpi.ex) when present; otherwise the group's settings.
const assert = require('node:assert/strict');
const { handleCm: handle } = require('./helpers.js');
const { memStore } = require('./helpers.js');
const store = memStore(); const tok = {};
for (const c of ['H01', 'S01', 'HS1']) tok[c] = handle({ a: 'login', code: c, pin: '1234' }, store).token;
const as = c => (a, x) => handle(Object.assign({ a, t: tok[c] }, x || {}), store);
const ok = r => { assert.equal(r.ok, true, r.err); return r; };
const HR = as('H01'), B = ok(HR('boot')).boot, e = B.staff.find(s => s.code === 'S01'), g = B.config.groups[e.group];
const items = [{ t: 'a', target: '', w: g.w[0] - 10 }, { t: 'b', target: '', w: 10 }];
const ex = { w: g.w, ii: { sup: 7, peer: 5, sac: 3 }, iii: [{ t: 'x', u: '%', tg: '', w: 5 }, { t: 'y', u: '%', tg: '', w: 10 }], iv: [{ t: 'z', u: '%', tg: '', w: 1 }, { t: 'q', u: '%', tg: '', w: 3 }] };
ok(HR('kpiUpload', { list: [{ emp: 'S01', items, ex }] }));
let k = ok(as('S01')('boot')).boot.kpi.find(x => x.emp === 'S01');
assert.deepEqual(k.ex.split, { sup: 46.67, sub: 0, peer: 33.33, sac: 20 });     // 7/5/3 → % of II
assert.equal(k.ex.iii.length, 2);
// wrong I-weight in ex.w is ignored; bad item weight is refused
ok(HR('kpiUpload', { list: [{ emp: 'S01', items, ex: Object.assign({}, ex, { w: [1, 2, 3, 94] }) }] }));
assert.equal(ok(as('S01')('boot')).boot.kpi.find(x => x.emp === 'S01').ex.w, undefined);
assert.equal(HR('kpiUpload', { list: [{ emp: 'S01', items, ex: { iii: [{ t: 'x', w: -1 }] } }] }).ok, false);
ok(HR('kpiUpload', { list: [{ emp: 'S01', items: items.map((x, i) => Object.assign({ n: i + 1 }, x)), ex: Object.assign({}, ex, { iiRows: [{ n: 1, k: 'sup', t: 'a', u: '%', tg: '80%', w: 7 }, { n: 4, k: 'sac', t: 'b', u: '%', tg: '10%', w: 3 }] }) }] }));
const kk = ok(as('S01')('boot')).boot.kpi.find(x => x.emp === 'S01');
assert.deepEqual(kk.ex.iiRows.map(r => [r.n, r.k]), [[1, 'sup'], [4, 'sac']]);   // Excel numbering (1,4) and II rows kept
assert.equal(kk.items[1].n, 2);
ok(HR('kpiUpload', { list: [{ emp: 'S01', items, ex }] }));
// the evaluator's form takes the file's III/IV item counts, and the score uses the file's weights
ok(HR('evalAdd', { emps: ['S01'], fids: ['overall'], raters: ['HS1'] }));
ok(HR('roundStatus', { id: 'R2026', status: 'eval' }));
assert.equal(as('HS1')('answerSubmit', { form: 1, emp: 'S01', ans: { i: [100, 100], iii: [100, 100, 100], iv: [100, 100], sac: 100 } }).ok, false);   // g.iii.length would be wrong
ok(as('HS1')('answerSubmit', { form: 1, emp: 'S01', ans: { i: [100, 100], iii: [100, 0], iv: [100, 100], sac: 100 } }));
const r = ok(HR('boot')).boot.results.find(x => x.emp === 'S01');
assert.ok(Math.abs(r.III - (100 * 5 / 15) * g.w[2] / 100) < 1e-9);                      // (100*5 + 0*10)/15 = 33.3% of III
assert.deepEqual(r.eg.iii.map(x => x.w), [5, 10]);
assert.equal(r.parts.sac, 100);
console.log('perperson: all passed');
// file with a "from the line manager" row: the overall form asks for it (required) and it feeds II.sup; HR sets the peer part
const exR = Object.assign({}, ex, { iiRows: [{ n: 1, k: 'sup', t: 'sup', u: '%', tg: '80%', w: 7 }, { n: 3, k: 'peer', t: 'peer', u: '%', tg: '10%', w: 5 }, { n: 4, k: 'sac', t: 'sac', u: '%', tg: '10%', w: 3 }] });
ok(as('H01')('answerReopen', { id: ok(HR('boot')).boot.hr.answers.find(a => a.emp === 'S01' && a.form === 1).id }));
ok(HR('kpiUpload', { list: [{ emp: 'S01', items, ex: exR }] }));
const A1 = { i: [100, 100], iii: [100, 0], iv: [100, 100], sac: 100 };
assert.equal(as('HS1')('answerSubmit', { form: 1, emp: 'S01', ans: A1 }).ok, false);               // sup missing
ok(as('HS1')('answerSubmit', { form: 1, emp: 'S01', ans: Object.assign({ sup: 80 }, A1) }));
let r2 = ok(HR('boot')).boot.results.find(x => x.emp === 'S01');
assert.equal(r2.parts.sup, 80);
const a1sc = () => ok(HR('boot')).boot.hr.answers.find(a => a.emp === 'S01' && a.form === 1).sc;
assert.equal(a1sc(), r2.total);                                                                      // per-form score = total from this form alone (I+II+III+IV)
assert.equal(as('S01')('peerSet', { emp: 'S01', v: 90 }).ok, false);                                // only HR
assert.equal(HR('peerSet', { emp: 'S01', v: 120 }).ok, false);
ok(HR('peerSet', { emp: 'S01', v: 90 }));
r2 = ok(HR('boot')).boot.results.find(x => x.emp === 'S01');
assert.equal(r2.parts.peer, 90); assert.equal(r2.peerHR, 90);
ok(HR('answerReopen', { id: ok(HR('boot')).boot.hr.answers.find(a => a.emp === 'S01' && a.form === 1).id }));
ok(HR('kpiUpload', { list: [{ emp: 'S01', items, ex: exR }] }));                                     // re-upload keeps HR's peer score
assert.equal(ok(HR('boot')).boot.results.find(x => x.emp === 'S01').peerHR, 90);
ok(HR('peerSet', { emp: 'S01', v: '' }));
assert.equal(ok(HR('boot')).boot.results.find(x => x.emp === 'S01').peerHR, null);
ok(HR('peerSet', { list: [{ emp: 'S01', v: 75 }] }));                                              // several people in one call
assert.equal(ok(HR('boot')).boot.results.find(x => x.emp === 'S01').peerHR, 75);
assert.equal(HR('peerSet', { list: [{ emp: 'S01', v: 101 }] }).ok, false);
ok(HR('peerSet', { list: [{ emp: 'S01', v: '' }] }));
console.log('perperson (sup + HR peer): passed');
// long targets are kept whole; a 0% section IV is kept for display (iv0) without counting in the score
const longTg = '≥ 70%; ' + 'x'.repeat(100);
const exZ = Object.assign({}, ex, { iii: [{ t: 'x', u: '%', tg: longTg, w: 5 }, { t: 'y', u: '%', tg: '', w: 10 }], iv: undefined, iv0: [{ n: 1, t: 'z', u: '%', tg: '≥ 80%', w: 0 }], w: undefined });
ok(HR('answerReopen', { id: ok(HR('boot')).boot.hr.answers.find(a => a.emp === 'S01' && a.form === 1).id }));
ok(HR('kpiUpload', { list: [{ emp: 'S01', items, ex: exZ }] }));
const kz = ok(HR('boot')).boot.kpi.find(x => x.emp === 'S01');
assert.equal(kz.ex.iii[0].tg, longTg);
assert.deepEqual(kz.ex.iv0.map(o => [o.n, o.w]), [[1, 0]]);
assert.equal(kz.ex.iv, undefined);
console.log('perperson (long tg, iv0): passed');
