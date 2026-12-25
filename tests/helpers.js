const crypto = require('node:crypto');
const { seedDb } = require('../src/seed.js');
const clone = o => JSON.parse(JSON.stringify(o));

function memStore(seed) {
  const st = { t: 1e12 };
  const hash = s => crypto.createHash('sha256').update('salt' + s).digest('hex');
  let db = clone(seed || seedDb(hash));
  if (!db.config) db.config = Object.assign(clone(require('../src/scoring.js').DEFAULT_CONFIG), { peerNeed: 1 });   // old tests count a single peer; the min-5 rule has its own test (peermin.test.js)
  return {
    load: () => clone(db),
    save: (d, ch) => { for (const k of ch) db[k] = clone(d[k]); },
    hash, now: () => st.t, uuid: () => crypto.randomUUID(), lock: fn => fn(),
    tick: ms => { st.t += ms; }, raw: () => db
  };
}
// ເໝືອນ handle ແຕ່ໃສ່ຄຳເຫັນໃຫ້ທຸກຂໍ້ທີ່ບໍ່ມີ — ສຳລັບ test ທີ່ບໍ່ໄດ້ທົດສອບກົດບັງຄັບຄຳເຫັນ
function handleCm(req, store) {
  if (req.a === 'answerSubmit' && req.ans) {
    const cm = {};
    for (const n of ['i', 'iii', 'iv', 'sac', 'sup', 'v']) [].concat(req.ans[n] == null ? [] : req.ans[n]).forEach((_, i) => { cm[n + '.' + i] = 'x'; });
    req = Object.assign({}, req, { ans: Object.assign({}, req.ans, { cm: Object.assign(cm, req.ans.cm) }) });
  }
  return require('../src/server.js').handle(req, store);
}
module.exports = { memStore, clone, handleCm };
