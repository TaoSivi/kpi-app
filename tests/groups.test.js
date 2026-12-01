// ທົດສອບທຸກກຸ່ມ (7 ກຸ່ມ) ຕັ້ງແຕ່ຕົ້ນຈົນຈົບ: KPI (HR ກວດ → ພະນັກງານຕົກລົງ → ອະນຸມັດ) → ຟອມ ①②③④ → ຜົນ = 100%
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const R = __dirname + '/../';
const { handle } = require(R + 'src/server.js');
const SC = require(R + 'src/scoring.js');
const { memStore } = require(R + 'tests/helpers.js');
const C = SC.DEFAULT_CONFIG;
const hash = s => crypto.createHash('sha256').update('salt' + s).digest('hex');
const mk = (code, group, sup, roles = [], dept = 'ບໍລິຫານ') => ({ code, name: 'ຄົນ ' + code, dept, div: '', pos: group || 'ຜູ້ບໍລິຫານ', group, sup, appr: '', roles, active: true, pin: hash('1234'), fails: 0, lockUntil: 0 });
const staff = [
  mk('P01', '', '', ['PRESIDENT']), mk('D01', '', 'P01'), mk('H01', 'SPEC', 'D01', ['HR'], 'HR'),
  mk('HD', 'HEAD_DEPT', 'D01', [], 'A'), mk('HS', 'HEAD_SEC', 'HD', [], 'A'), mk('SN', 'SENIOR', 'HD', [], 'B'),
  mk('SP', 'SPEC', 'HS', [], 'A'), mk('SP2', 'SPEC', 'HS', [], 'B'), mk('SV', 'SERVICE', 'HD', [], 'C'), mk('AU', 'AUDIT', 'D01', [], 'D'), mk('SE', 'SECRET', 'D01', [], 'E')
];
// HR's assignments (no org chart): supervisor gets the KPI file + supervisor form, subordinates the team form, 4 hand-picked peers
const evald0 = staff.filter(s => C.groups[s.group]), peers = [];
for (const e of evald0) {
  const g = C.groups[e.group], row = (by, form, fid) => peers.push({ round: 'R1', emp: e.code, by, form, fid });
  row(e.sup, 1, 'overall:' + e.group); row(e.sup, 2, g.fs.sup);
  if (g.split.sub > 0) staff.filter(s => s.sup === e.code).forEach(s => row(s.code, 4, g.fs.team));
  evald0.filter(p => p.code !== e.code && p.code !== e.sup && p.sup !== e.code).slice(0, 4).forEach(p => row(p.code, 3, g.fs.peer));
}
const store = memStore({ staff, rounds: [{ id: 'R1', name: 'test', status: 'setup', at: 0 }], kpi: [], peers, answers: [], sessions: [], results: [], config: null });
const tok = {};
for (const s of staff) tok[s.code] = handle({ a: 'login', code: s.code, pin: '1234' }, store).token;
const as = c => (a, x) => handle(Object.assign({ a, t: tok[c] }, x || {}), store);
const ok = r => { assert.equal(r.ok, true, r.err); return r; };
const evald = staff.filter(s => C.groups[s.group]);
const HR = as('H01');

// 1) KPI: each supervisor sets 2 items = group's weight I; full approval chain
for (const e of evald) {
  const w = C.groups[e.group].w[0];
  ok(as(e.sup)('kpiSave', { emp: e.code, items: [{ t: 'ຕົວຊີ້ວັດ 1', target: 'x', w: w - 5 }, { t: 'ຕົວຊີ້ວັດ 2', target: '', w: 5 }] }));
  ok(as(e.sup)('kpiSubmit', { emp: e.code }));
  ok(HR('kpiHr', { emp: e.code, ok: true }));
  ok(as(e.code)('kpiAck', { ok: true }));
  let st = store.raw().kpi.find(k => k.emp === e.code).status;
  if (st === 'appr') { const who = Object.keys(tok).find(c => ok(as(c)('boot')).boot.duties.some(d => d.kind === 'kpiAppr' && d.emp === e.code)); assert.ok(who, 'no approver for ' + e.code); ok(as(who)('kpiAppr', { emp: e.code, ok: true })); }
  ok(as('P01')('kpiPres', { emps: [e.code], ok: true }));
  assert.equal(store.raw().kpi.find(k => k.emp === e.code).status, 'ok', 'KPI not approved ' + e.code);
}
// 2) open the round (peers were picked by HR above; nothing is split automatically)
const bySup = c => staff.filter(s => s.sup === c).map(s => s.code);
ok(HR('roundStatus', { id: 'R1', status: 'eval' }));

// 3) who must fill which forms (from the duty lists the server hands out)
const need = {};   // emp -> {1:[by],2:[by],3:[by],4:[by]}
for (const s of staff) for (const d of ok(as(s.code)('boot')).boot.duties) {
  if (!/^f[1-4]$/.test(d.kind)) continue;
  const n = Number(d.kind[1]); need[d.emp] = need[d.emp] || { 1: [], 2: [], 3: [], 4: [] }; need[d.emp][n].push(s.code);
  assert.ok(!d.blocked, `blocked duty ${d.kind} ${d.emp}`);
}
for (const e of evald) {
  const n = need[e.code], g = C.groups[e.group], leader = g.split.sub > 0 && staff.some(s => s.sup === e.code);
  const types = [1, 2, 3, 4].filter(k => n[k].length);
  assert.deepEqual(n[1], [e.sup]); assert.deepEqual(n[2], [e.sup]);
  assert.equal(n[3].length, 4);
  for (const by of n[3]) { const p = staff.find(s => s.code === by); assert.ok(by !== e.code && by !== e.sup && p.sup !== e.code, 'bad peer ' + by + ' for ' + e.code); }
  if (leader) { assert.deepEqual(n[4].sort(), bySup(e.code).sort(), 'form4 subs ' + e.code); assert.equal(types.length, 4); }
  else { assert.equal(n[4].length, 0); assert.equal(types.length, 3); }
}

// 4) submit every form with 100% on every item, using the form the group was given in the library
const pc = n => Array(n).fill(100);
const formOf = (g, kind) => C.forms.find(f => f.id === g.fs[kind]);
for (const e of evald) {
  const g = C.groups[e.group];
  const f1 = { i: [100, 100], iii: pc(g.iii.length), iv: g.w[3] ? pc(g.iv.length) : [], sac: 100, str: 'ດີ', imp: '', cmt: '' };
  ok(as(e.sup)('answerSubmit', { form: 1, emp: e.code, ans: f1 }));
  ok(as(e.sup)('answerSubmit', { form: 2, emp: e.code, ans: { v: pc(formOf(g, 'sup').items.length) } }));
  for (const by of need[e.code][3]) ok(as(by)('answerSubmit', { form: 3, emp: e.code, ans: { v: pc(formOf(g, 'peer').items.length) } }));
  for (const by of need[e.code][4]) ok(as(by)('answerSubmit', { form: 4, emp: e.code, ans: { v: pc(formOf(g, 'team').items.length) } }));
}
ok(HR('roundStatus', { id: 'R1', status: 'closed' }));
const res = ok(HR('boot')).boot.results;
for (const e of evald) {
  const r = res.find(x => x.emp === e.code), g = C.groups[e.group];
  assert.equal(r.total, 100); assert.equal(r.grade, 'A'); assert.equal(r.redistributed, false);
}
console.log('groups: all passed (' + evald.length + ' people, 7 groups)');
