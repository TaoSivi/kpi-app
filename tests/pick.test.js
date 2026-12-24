// Self-pick: anyone picks any number of people to rate with the one leadership form; the rated person never sees who picked them.
const assert = require('node:assert/strict');
const { handle } = require('../src/server.js');
const { memStore } = require('./helpers.js');
const store = memStore(); const tok = {};
for (const c of ['H01', 'S01', 'S02', 'HS1', 'V01']) tok[c] = handle({ a: 'login', code: c, pin: '1234' }, store).token;
const as = c => (a, x) => handle(Object.assign({ a, t: tok[c] }, x || {}), store);
const ok = r => { assert.equal(r.ok, true, r.err); return r; };
const bad = (r, re) => { assert.equal(r.ok, false, 'expected error'); if (re) assert.match(r.err, re); return r; };
const V = as('V01'), fid = ok(V('boot')).boot.pick.fid;

bad(V('pickSet', { emps: ['V01'] }), /ຕົນເອງ/);
ok(V('pickSet', { emps: ['S01', 'S02', 'S03', 'HS1', 'HD1', 'HD2'] }));   // one rater may pick any number
let b = ok(V('pickSet', { emps: ['S01', 'S02'] })).boot;
assert.deepEqual(b.pick.mine.sort(), ['S01', 'S02']);
assert.ok(b.duties.some(d => d.kind === 'f3' && d.emp === 'S01' && d.fid === fid));          // shows up as a person to rate

// HR re-assigning S01's peers keeps V01's own pick (and its "self" mark)
ok(as('H01')('evalAdd', { emps: ['S01'], fids: ['peer-spec'], raters: ['HS1'] }));
assert.deepEqual(ok(V('boot')).boot.pick.mine.sort(), ['S01', 'S02']);

// rate S01, then S01 can't be dropped; S02 can
ok(as('H01')('roundStatus', { id: 'R2026', status: 'eval' }));
const items = ok(V('boot')).boot.config.forms.find(f => f.id === fid).items.length;
ok(V('answerSubmit', { form: 3, emp: 'S01', fid, ans: { v: Array(items).fill(80) } }));
bad(V('pickSet', { emps: ['S02'] }), /ສົ່ງຟອມແລ້ວ/);
assert.deepEqual(ok(V('pickSet', { emps: ['S01'] })).boot.pick.mine, ['S01']);

// the rated person sees no rater names anywhere in their boot
const s01 = JSON.stringify(ok(as('S01')('boot')).boot.duties) + JSON.stringify(ok(as('S01')('boot')).boot.results);
assert.ok(!s01.includes('V01'));

// at most 5 peer raters per person: 6th self-pick, HR assignment and import are all refused; a freed slot can be taken
const H = as('H01'), all = store.raw().staff.map(s => s.code), add = (emp, raters, x) => H('evalAdd', Object.assign({ emps: [emp], fids: [fid], raters }, x));
const T = 'S03', free = all.filter(c => ![T, 'V01', 'S02', 'H01'].includes(c));
const n0 = ok(V('boot')).boot.pick.n[T]; assert.equal(n0, 0);
ok(add(T, free.slice(0, 4))); ok(as('S02')('pickSet', { emps: [T] }));                      // 5/5
assert.equal(ok(V('boot')).boot.pick.n[T], 5); assert.equal(ok(V('boot')).boot.pick.max, 5);
bad(V('pickSet', { emps: ['S01', T] }), /ຄົບ 5/);
assert.deepEqual(ok(V('boot')).boot.pick.mine, ['S01']);                                    // refused = nothing saved
bad(add(T, ['V01']), /ຄົບ 5/);
bad(H('evalImport', { rows: [{ emp: T, by: 'V01', fid }] }), /ຄົບ 5/);
bad(H('evalImport', { replace: true, rows: free.slice(0, 6).map(by => ({ emp: T, by, fid })) }), /ຄົບ 5/);
ok(as('S02')('pickSet', { emps: [T] })); ok(add(T, free.slice(0, 1)));                      // already counted → fine
ok(add(T, [free[0]], { remove: true })); ok(V('pickSet', { emps: ['S01', T] }));            // slot freed
// legacy rows above the cap keep working, but cannot grow
store.raw().peers.push({ round: 'R2026', emp: T, by: free[5], form: 3, fid }, { round: 'R2026', emp: T, by: free[6], form: 3, fid });
ok(V('pickSet', { emps: ['S01', T] })); ok(add(T, [free[5]], { remove: true })); bad(add(T, [free[5]]), /ຄົບ 5/);
console.log('pick: all passed');
