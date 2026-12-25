// ນ້ຳໜັກຕາມໄຟລ໌ KPI ຂອງແຕ່ລະຄົນ ບໍ່ຂຶ້ນກັບກຸ່ມ
const assert = require('assert'), { fileW, effG, score, DEFAULT_CONFIG } = require('../src/scoring.js');
assert.deepEqual(fileW({ w: [50, 20, 15, 5] }, 50), [50, 20, 15, 5]);   // ລວມ 90 → ໃຊ້ຕາມໄຟລ໌
assert.equal(fileW({ w: [50, 20, 15, 5] }, 45), null);                   // ຫົວຂໍ້ບໍ່ກົງກັບຕົວຊີ້ວັດ
assert.equal(fileW({ w: [70, 20, 15, 5] }, 70), null);                   // ເກີນ 100
assert.equal(fileW({ w: [50, -5, 15, 5] }, 50), null);
assert.equal(fileW(undefined, 50), null);
const kpi = { items: [{ t: 'x', w: 50 }], ex: { w: [50, 20, 15, 5], split: { sup: 100 }, iii: [{ w: 15 }], iv: [{ w: 5 }] } };
assert.deepEqual(effG(DEFAULT_CONFIG, 'HEAD_SEC', kpi).w, [50, 20, 15, 5]);
const r = score(DEFAULT_CONFIG, 'HEAD_SEC', kpi.items, { i: [100], iii: [100], iv: [100], sup: 100 }, [], [], [], kpi);
assert.equal(r.total, 90);
console.log('filew ok');
