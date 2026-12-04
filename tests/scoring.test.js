const assert = require('node:assert/strict');
const S = require('../src/scoring.js');
const C = S.DEFAULT_CONFIG;
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} != ${b}`);
const all = (n, p) => Array(n).fill(p);
const fm = (p, n) => ({ v: all(n || 8, p), w: all(n || 8, 1) });         // a filled evaluator form: every item = p %
const f1of = (g, p, extra) => Object.assign({ i: [100], iii: all(C.groups[g].iii.length, p), iv: all(C.groups[g].iv.length, p), sac: p }, extra || {});

// weighted average follows the weights of the form
near(S.wavg([100, 50], [3, 1]), 87.5); near(S.wavg([80, 80, 80], [1, 2, 3]), 80); assert.equal(S.wavg([], []), null);

// SPEC example (Excel form weights): I 65 + II 5.6 + III 12 + IV 3 = 85.6 B
{
  const r = S.score(C, 'SPEC', [{ w: 50 }, { w: 25 }],
    { i: [90, 80], iii: all(5, 80), iv: all(3, 100), sac: 100 }, fm(80), [fm(60, 6)], []);
  near(r.parts.sup, 80); near(r.parts.peer, 60); near(r.parts.sac, 100);
  near(r.I, 65); near(r.II, 5.6); near(r.III, 12); near(r.IV, 3);
  assert.equal(r.total, 85.6); assert.equal(r.grade, 'B'); assert.equal(r.complete, true); assert.equal(r.redistributed, false);
}

// uneven weights inside a section (SPEC III = 5/3/3/2/2 of 15): the heavy item counts more
{
  const g = C.groups.SPEC, w = g.iii.map(i => i.w);
  assert.deepEqual(w, [5, 3, 3, 2, 2]);
  const r = S.score(C, 'SPEC', [{ w: 100 }], { i: [0], iii: [100, 0, 0, 0, 0], iv: all(3, 0), sac: 0 }, fm(0), [], []);
  near(r.III, 5 / 15 * 100 * 15 / 100);                       // 5 of 15 points
}

// HEAD_DEPT with no peer answers → peer weight redistributed (sup 50 / sub 30 / sac 10)
{
  const r = S.score(C, 'HEAD_DEPT', [{ w: 60 }], f1of('HEAD_DEPT', 100), fm(80), [], [fm(60, 7)]);
  near(r.parts.sup, 80); near(r.parts.sub, 60); near(r.parts.sac, 100);
  assert.equal(r.parts.peer, null); assert.equal(r.redistributed, true);
  near(r.II, (80 * 50 + 60 * 30 + 100 * 10) / 90 * 20 / 100);
  assert.ok(r.total <= 100);
}

// rounding boundary
assert.equal(S.round1(94.95), 95); assert.equal(S.grade(95), 'A');
assert.equal(S.grade(94.9), 'B'); assert.equal(S.grade(85), 'B'); assert.equal(S.grade(84.9), 'C');
assert.equal(S.grade(75), 'C'); assert.equal(S.grade(65), 'D'); assert.equal(S.grade(64.9), 'E');

// f1 missing → incomplete
{
  const r = S.score(C, 'SPEC', [{ w: 75 }], null, fm(100), [], []);
  assert.equal(r.complete, false); assert.equal(r.total, null); assert.equal(r.grade, null);
}

// every group all-100 = 100 (SERVICE has no IV)
for (const k of Object.keys(C.groups)) {
  const g = C.groups[k];
  const r = S.score(C, k, [{ w: g.w[0] }], f1of(k, 100), fm(100), [fm(100, 6)], g.split.sub ? [fm(100, 7)] : []);
  near(r.total, 100); assert.equal(r.grade, 'A');
}

// library + config validation
assert.deepEqual(S.validateConfig(C), []);
assert.equal(C.forms.length, 14);
for (const f of C.forms) near(f.items.reduce((s, i) => s + i.w, 0), 100);                // every Excel form sums to 100%
{
  const bad = JSON.parse(JSON.stringify(C)); bad.groups.SPEC.w = [75, 7, 15, 2];
  assert.equal(S.validateConfig(bad).length, 1);
  const noForm = JSON.parse(JSON.stringify(C)); noForm.forms = noForm.forms.filter(f => f.id !== 'peer-spec');
  assert.ok(S.validateConfig(noForm).some(e => /ເພື່ອນຮ່ວມງານປະເມີນ/.test(e)));        // groups still using a deleted form
  const wrongKind = JSON.parse(JSON.stringify(C)); wrongKind.groups.SPEC.fs.sup = 'peer-spec';
  assert.ok(S.validateConfig(wrongKind).length >= 1);
  const zeroW = JSON.parse(JSON.stringify(C)); zeroW.forms[0].items[0].w = 0;
  assert.ok(S.validateConfig(zeroW).some(e => /ນ້ຳໜັກ/.test(e)));
}
for (const [k, g] of Object.entries(C.groups)) {
  assert.equal(g.w.reduce((a, b) => a + b, 0), 100, k);
  assert.equal(Object.values(g.split).reduce((a, b) => a + b, 0), 100, k);
  near(g.iii.reduce((s, i) => s + i.w, 0), k === 'AUDIT' ? g.iii.length : g.w[2]);   // III items sum to the group's III weight
}
assert.equal(S.hasSub(C, 'HEAD_DEPT'), true); assert.equal(S.hasSub(C, 'HEAD_SEC'), true);
assert.equal(S.hasSub(C, 'SPEC'), false); assert.equal(S.hasSub(C, 'AUDIT'), false);
console.log('scoring: all passed');
