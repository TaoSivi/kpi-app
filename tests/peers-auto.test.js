// Peers are not hand-assigned: Admin sets a number (peerCount) and the system splits colleagues evenly.
const assert = require('node:assert/strict');
const { handle } = require('../src/server.js');
const { memStore } = require('./helpers.js');

function world() {
  const store = memStore(); const tok = {};
  for (const c of ['H01', 'S01', 'V01']) tok[c] = handle({ a: 'login', code: c, pin: '1234' }, store).token;
  const as = c => (a, x) => handle(Object.assign({ a, t: tok[c] }, x || {}), store);
  return { store, HR: as('H01'), S01: as('S01') };
}
const ok = r => { assert.equal(r.ok, true, r.err); return r; };
const bad = (r, re) => { assert.equal(r.ok, false, 'expected error'); if (re) assert.match(r.err, re); return r; };
const peersOf = (store, emp) => store.raw().peers.filter(p => p.emp === emp && (p.form || 3) === 3).map(p => p.by);

for (let run = 0; run < 40; run++) {
  const { store, HR } = world();
  const staff = store.raw().staff, ev = staff.filter(s => s.group), by = c => staff.find(s => s.code === c);
  ok(HR('peerCountSet', { n: 4 }));
  ok(HR('evalAdd', { emps: ['S01'], fids: ['peer-spec'], raters: ['V01'] }));                    // a hand-picked peer survives opening the round
  ok(HR('roundStatus', { id: 'R2026', status: 'eval' }));
  const load = {};
  for (const e of ev) {
    const ps = peersOf(store, e.code);
    assert.equal(ps.length, 4, e.code + ' has ' + ps.length);
    assert.equal(new Set(ps).size, 4);
    for (const c of ps) {
      const p = by(c);
      assert.ok(p.group && p.active, 'peer must be an active evaluated person');
      assert.ok(c !== e.code && c !== e.sup && p.sup !== e.code, `invalid pair ${c} → ${e.code}`);
      load[c] = (load[c] || 0) + 1;
    }
  }
  assert.ok(peersOf(store, 'S01').includes('V01'));
  const loads = ev.map(e => load[e.code] || 0);
  assert.ok(Math.max(...loads) - Math.min(...loads) <= 2, 'uneven workload ' + loads.join());   // everyone evaluates about the same number of colleagues
  // re-running only tops up; reset replaces everything
  ok(HR('peersAuto', {}));
  assert.equal(store.raw().peers.length, ev.length * 4);
  ok(HR('peersAuto', { reset: true }));
  assert.equal(store.raw().peers.length, ev.length * 4);
}

// 0 = off, bad numbers rejected, permission needed, small pool doesn't crash or duplicate
{
  const { store, HR, S01 } = world();
  bad(S01('peerCountSet', { n: 3 }), /ສິດ/);
  for (const n of [-1, 11, 2.5, 'x']) bad(HR('peerCountSet', { n }), /0–10/);
  ok(HR('peerCountSet', { n: 0 }));
  ok(HR('roundStatus', { id: 'R2026', status: 'eval' }));
  assert.equal(store.raw().peers.length, 0);
  bad(S01('peersAuto', {}), /ສິດ/);
  ok(HR('peerCountSet', { n: 10 }));
  ok(HR('peersAuto', {}));
  const ev = store.raw().staff.filter(s => s.group);
  for (const e of ev) { const ps = peersOf(store, e.code); assert.equal(new Set(ps).size, ps.length); assert.ok(ps.length <= 10); assert.ok(ps.length >= 5); }
  ok(HR('roundStatus', { id: 'R2026', status: 'closed' }));
  bad(HR('peersAuto', {}), /ບໍ່ມີຮອບ/);                                 // needs an open round
}
console.log('peers-auto: all passed (40 random splits)');
