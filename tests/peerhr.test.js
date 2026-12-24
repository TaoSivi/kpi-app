// ຄະແນນເພື່ອນທີ່ HR ກອກ: ບໍ່ປ່ຽນຊື່ດ້ານ II, ບໍ່ຫາຍເມື່ອອັບໂຫລດໃໝ່, ບໍ່ຕິດໄປຮອບໃໝ່, ກອກບໍ່ໄດ້ຕອນປິດຮອບ
const assert = require('node:assert/strict');
const { memStore } = require('./helpers.js'), { handle } = require('../src/server.js');
const st = memStore(), t = handle({ a: 'login', code: 'H01', pin: '1234' }, st).token;
const HR = (a, q) => handle({ a, t, ...q }, st), ok = r => { assert.ok(r.ok, r.err); return r.boot; };
const V = b => b.results.find(x => x.emp === 'V01');
const up = () => ok(HR('kpiUpload', { list: [{ emp: 'V01', items: [{ t: 'x', w: 80 }] }] }));
const name = up().config.groups.SERVICE.iiName;
let b = ok(HR('peerSet', { emp: 'V01', v: 77 }));
assert.equal(V(b).eg.iiName, name);
assert.equal(V(up()).peerHR, 77);
ok(HR('roundStatus', { id: 'R2026', status: 'eval' })); ok(HR('roundStatus', { id: 'R2026', status: 'closed' }));
assert.match(HR('peerSet', { emp: 'V01', v: 50 }).err, /ບໍ່ມີຮອບ/);
b = ok(HR('roundCreate', { name: 'ປີ 2027', copyKpi: true }));
assert.equal(b.round.name, 'ປີ 2027'); assert.equal(V(b).items.length, 1); assert.equal(V(b).peerHR, null);
console.log('peerhr: passed');
