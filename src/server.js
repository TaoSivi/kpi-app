// ກົດລະບຽບ ແລະ ສິດທັງໝົດ ຢູ່ບ່ອນນີ້. ແລ່ນໄດ້ທັງ Apps Script, browser (ໂໝດທົດລອງ) ແລະ node tests.
// store = {load, save(db, tables), hash, now, uuid, lock(fn)}
const SC = typeof require !== 'undefined' && typeof module !== 'undefined'
  ? require('./scoring.js') : { DEFAULT_CONFIG, score, hasSub, validateConfig };
const TABLES = ['staff', 'rounds', 'kpi', 'peers', 'answers', 'sessions', 'results', 'roles'];
const ROUND_FLOW = { setup: ['eval'], eval: ['setup', 'closed'], closed: ['eval', 'published'], published: ['closed'] };
// ສິດທີ່ Admin ກຳນົດໃຫ້ແຕ່ລະບົດບາດໄດ້. ADMIN ມີທຸກສິດ ແລະ ແກ້ໄຂບໍ່ໄດ້.
const PERMS = ['staff', 'roles', 'round', 'peers', 'config', 'kpiReview', 'kpiFinal', 'progress', 'results'];
const DEFAULT_ROLES = [
  { code: 'ADMIN', name: 'ຜູ້ດູແລລະບົບ (Admin)', perms: PERMS.slice() },
  { code: 'HR', name: 'HR', perms: PERMS.filter(p => p !== 'roles' && p !== 'kpiFinal') },
  { code: 'PRESIDENT', name: 'ປະທານ', perms: ['kpiFinal'] }
];
const clone = o => JSON.parse(JSON.stringify(o));

function permsOf(s, roles) {
  return new Set((s.roles || []).flatMap(c => (roles.find(r => r.code === c) || { perms: [] }).perms));
}
function E(msg) { const e = new Error(msg); e.user = true; return e; }
const NOAUTH = 'ກະລຸນາເຂົ້າລະບົບໃໝ່';
const NOPERM = 'ທ່ານບໍ່ມີສິດເຮັດລາຍການນີ້';

function handle(req, store) {
  try { return store.lock(() => run(req || {}, store)); }
  catch (e) { return { ok: false, err: e.user ? e.message : 'ລະບົບຜິດພາດ: ' + e.message }; }
}

function run(req, store) {
  const db = store.load();
  for (const k of TABLES) db[k] = db[k] || [];
  if (!db.roles.length) db.roles = clone(DEFAULT_ROLES);
  const adm = db.roles.find(r => r.code === 'ADMIN');
  if (adm) adm.perms = PERMS.slice(); else db.roles.unshift(clone(DEFAULT_ROLES[0]));
  const X = ctx(db, loadConfig(db.config), store);
  if (req.a === 'login') return login(X, req);
  const fn = ACTIONS[req.a];
  if (!fn) throw E('ບໍ່ຮູ້ຈັກຄຳສັ່ງ');
  const u = X.auth(req.t);
  fn(X, u, req);
  if (X.ch.size) store.save(db, [...X.ch]);
  return { ok: true, boot: boot(X, u, req) };
}

// ການຕັ້ງຄ່າເກົ່າ (ກ່ອນມີຄັງຟອມ) ໃຊ້ບໍ່ໄດ້ແລ້ວ — ໃຊ້ຄ່າໃໝ່ ແຕ່ເກັບຊື່ບໍລິສັດ/ຈຳນວນເພື່ອນ/ແມ່ແບບດ້ານ I ໄວ້
function loadConfig(saved) {
  const d = clone(SC.DEFAULT_CONFIG);
  if (!saved) return d;
  if (Array.isArray(saved.forms) && saved.lib === d.lib) return saved;
  for (const k of ['orgName', 'peerCount', 'iTemplate']) if (saved[k] != null) d[k] = saved[k];
  const known = new Set(d.forms.map(f => f.id).concat(['peer-std', 'peer-headdept', 'team-head']));      // ຟອມທີ່ HR ເພີ່ມເອງ ຍັງຢູ່
  if (Array.isArray(saved.forms)) d.forms = d.forms.concat(saved.forms.filter(f => !known.has(f.id)));
  return d;
}

function ctx(db, cfg, store) {
  const X = { db, cfg, store, ch: new Set(), now: store.now() };
  X.by = code => db.staff.find(s => s.code === code);
  X.active = () => db.staff.filter(s => s.active !== false);
  X.evaluated = s => !!s && s.active !== false && !!cfg.groups[s.group];
  X.subs = code => X.active().filter(s => s.sup === code);
  // bootstrap: ຖ້າບໍ່ມີໃຜມີສິດ "ກຳນົດສິດ", ຄົນທີ່ມີສິດ "ຈັດການພະນັກງານ" ໄດ້ສິດນັ້ນ (ກັນລັອກຕົນເອງອອກ)
  X.perms = u => {
    const p = permsOf(u, db.roles);
    if (!p.has('roles') && p.has('staff') && !X.active().some(s => permsOf(s, db.roles).has('roles'))) p.add('roles');
    return p;
  };
  X.can = (u, p) => X.perms(u).has(p);
  X.pres = () => X.active().find(s => X.can(s, 'kpiFinal'));
  X.owner = e => { const r = X.openRound(); const l = r ? evaluators(X, r, e, 1) : []; return l[0] || (e && e.sup) || ''; };
  X.approverOf = e => { if (e.appr) return e.appr; const s = X.by(e.sup); return (s && s.sup) || null; };
  X.openRound = () => db.rounds.find(r => r.status === 'setup' || r.status === 'eval');
  X.round = id => (id && db.rounds.find(r => r.id === id)) || X.openRound() || db.rounds[db.rounds.length - 1] || null;
  X.kpi = (rid, emp) => db.kpi.find(k => k.round === rid && k.emp === emp);
  X.subAns = (rid, form, emp) => db.answers.filter(a => a.round === rid && a.form === form && a.emp === emp && a.status === 'sub');
  X.auth = t => {
    const s = t && db.sessions.find(x => x.t === t && x.exp > X.now);
    const u = s && X.by(s.code);
    if (!u || u.active === false) throw E(NOAUTH);
    return u;
  };
  X.need = cond => { if (!cond) throw E(NOPERM); };
  return X;
}

// ---------- login ----------
function login(X, req) {
  const code = String(req.code || '').trim().toUpperCase();
  const s = X.db.staff.find(x => x.code === code && x.active !== false);
  if (!s) throw E('ລະຫັດ ຫຼື PIN ບໍ່ຖືກ');
  if (!s.pin) {
    // ພະນັກງານທົ່ວໄປທີ່ຍັງບໍ່ມີ PIN ເຂົ້າດ້ວຍລະຫັດພະນັກງານຢ່າງດຽວ. ບັນຊີທີ່ມີບົດບາດ (HR/ປະທານ/Admin…) ຕ້ອງມີ PIN ສະເໝີ.
    if ((s.roles || []).length) throw E('ບັນຊີນີ້ຕ້ອງມີ PIN — ໃຫ້ HR ຕັ້ງ PIN ກ່ອນ');
  } else {
    if ((s.lockUntil || 0) > X.now) throw E('ໃສ່ PIN ຜິດຫຼາຍເທື່ອ, ລອງໃໝ່ຫຼັງ 15 ນາທີ');
    if (!String(req.pin || '')) throw E('ບັນຊີນີ້ມີ PIN — ກະລຸນາໃສ່ PIN');
    if (X.store.hash(String(req.pin)) !== s.pin) {
      s.fails = (s.fails || 0) + 1;
      if (s.fails >= 5) { s.lockUntil = X.now + 15 * 60e3; s.fails = 0; }
      X.store.save(X.db, ['staff']);
      throw E('ລະຫັດ ຫຼື PIN ບໍ່ຖືກ');
    }
  }
  s.fails = 0; s.lockUntil = 0;
  X.db.sessions = X.db.sessions.filter(x => x.exp > X.now);
  const t = X.store.uuid();
  X.db.sessions.push({ t, code: s.code, exp: X.now + 30 * 864e5 });
  X.store.save(X.db, ['staff', 'sessions']);
  return { ok: true, token: t, boot: boot(X, s, req) };
}

// ---------- KPI ----------
function kpiFor(X, u, emp, wantSup) {
  const r = X.openRound();
  if (!r) throw E('ບໍ່ມີຮອບປະເມີນທີ່ເປີດຢູ່');
  const e = X.by(emp);
  if (!X.evaluated(e)) throw E('ບໍ່ພົບພະນັກງານທີ່ຖືກປະເມີນ');
  if (wantSup) X.need(X.owner(e) === u.code);
  return { r, e, k: X.kpi(r.id, e.code) };
}
function hist(X, k, u, act, msg) { k.hist = (k.hist || []).concat({ at: X.now, by: u.code, act, msg: msg || '' }); X.ch.add('kpi'); }
function decide(X, u, k, ok, msg, next) {
  if (!ok && !String(msg || '').trim()) throw E('ກະລຸນາຂຽນເຫດຜົນທີ່ສົ່ງກັບ');
  k.status = ok ? next : 'draft';
  hist(X, k, u, ok ? 'ອະນຸມັດ' : 'ສົ່ງກັບ', msg);
}
const afterAppr = X => X.pres() ? 'pres' : 'ok';

function kpiSave(X, u, req) {
  const { r, e, k } = kpiFor(X, u, req.emp, true);
  if (k && k.status !== 'draft') throw E('KPI ນີ້ສົ່ງໄປແລ້ວ, ແກ້ບໍ່ໄດ້');
  const items = req.items;
  if (!Array.isArray(items) || !items.length || items.length > 10) throw E('ຕ້ອງມີຕົວຊີ້ວັດ 1–10 ຂໍ້');
  const clean = items.map(it => {
    const t = String(it.t || '').trim().slice(0, 200), w = Number(it.w);
    if (!t) throw E('ກະລຸນາໃສ່ຊື່ຕົວຊີ້ວັດ');
    if (!(w > 0 && w <= 100)) throw E('ນ້ຳໜັກຕ້ອງຢູ່ລະຫວ່າງ 1–100');
    return { t, target: String(it.target || '').trim().slice(0, 300), w };
  });
  if (k) k.items = clean;
  else X.db.kpi.push({ id: X.store.uuid(), round: r.id, emp: e.code, items: clean, status: 'draft', hist: [] });
  X.ch.add('kpi');
}
function kpiSubmit(X, u, req) {
  const { e, k } = kpiFor(X, u, req.emp, true);
  if (!k || k.status !== 'draft') throw E('ບໍ່ມີ KPI ຮ່າງ ໃຫ້ສົ່ງ');
  const need = X.cfg.groups[e.group].w[0], sum = k.items.reduce((s, it) => s + it.w, 0);
  if (Math.abs(sum - need) > 1e-9) throw E(`ນ້ຳໜັກລວມຕ້ອງ = ${need}% (ດຽວນີ້ ${sum}%)`);
  k.status = 'hr'; hist(X, k, u, 'ສົ່ງໃຫ້ HR ກວດ');
}
function kpiAck(X, u, req) {
  const { e, k } = kpiFor(X, u, u.code, false);
  if (!k || k.status !== 'ack') throw E('ບໍ່ມີ KPI ລໍຖ້າຮັບຮູ້');
  if (!req.ok && !String(req.msg || '').trim()) throw E('ກະລຸນາຂຽນເຫດຜົນທີ່ຂໍສົນທະນາ');
  k.status = req.ok ? (X.approverOf(e) ? 'appr' : afterAppr(X)) : 'draft';
  hist(X, k, u, req.ok ? 'ຮັບຮູ້' : 'ຂໍສົນທະນາ', req.msg);
}
function kpiHr(X, u, req) {
  X.need(X.can(u, 'kpiReview'));
  const { k } = kpiFor(X, u, req.emp, false);
  if (!k || k.status !== 'hr') throw E('KPI ນີ້ບໍ່ໄດ້ລໍຖ້າ HR ກວດ');
  decide(X, u, k, req.ok, req.msg, 'ack');
}
function kpiAppr(X, u, req) {
  const { e, k } = kpiFor(X, u, req.emp, false);
  X.need(X.approverOf(e) === u.code);
  if (!k || k.status !== 'appr') throw E('KPI ນີ້ບໍ່ໄດ້ລໍຖ້າອະນຸມັດ');
  decide(X, u, k, req.ok, req.msg, afterAppr(X));
}
function kpiPres(X, u, req) {
  X.need(X.can(u, 'kpiFinal'));
  for (const emp of req.emps || []) {
    const { k } = kpiFor(X, u, emp, false);
    if (!k || k.status !== 'pres') throw E('KPI ບາງລາຍການບໍ່ໄດ້ລໍຖ້າປະທານ');
    decide(X, u, k, req.ok, req.msg, 'ok');
  }
}
function kpiUnlock(X, u, req) {
  X.need(X.can(u, 'kpiReview'));
  const { r, e, k } = kpiFor(X, u, req.emp, false);
  if (!k || k.status === 'draft') throw E('KPI ນີ້ເປັນຮ່າງຢູ່ແລ້ວ');
  if (X.subAns(r.id, 1, e.code).length) throw E('ຟອມປະເມີນລວມຂອງຄົນນີ້ສົ່ງແລ້ວ — ຕ້ອງເປີດຄືນຟອມນັ້ນກ່ອນ');
  k.status = 'draft'; hist(X, k, u, 'HR ປົດລັອກ', req.msg);
}

// ---------- answers ----------
// ໃຜກອກຟອມ f ກ່ຽວກັບ e: ແຖວທີ່ Admin ເລືອກເອງ (ຕາຕະລາງ peers ມີຖັນ form; ຫວ່າງ = ຟອມ 3) ຊະນະ, ບໍ່ດັ່ງນັ້ນໃຊ້ຕາມໂຄງສ້າງ
const defaultRaters = (X, e, f) => (f <= 2 ? (e.sup ? [e.sup] : []) : f === 4 && SC.hasSub(X.cfg, e.group) ? X.subs(e.code).map(s => s.code) : []);
const ovId = e => 'overall:' + e.group;                  // ໄຟລ໌ KPI_<ກຸ່ມ>_2026 ຂອງຄົນນີ້
const defaultFormId = (X, e, form) => (form === 1 ? ovId(e) : ((X.cfg.pf || {})[e.code] || {})[FORM_KIND[form]] || ((X.cfg.groups[e.group] || {}).fs || {})[FORM_KIND[form]]);
// [{by, fid}] — ຜູ້ປະເມີນ 1 ຄົນ ກອກໄດ້ຫຼາຍຟອມກ່ຽວກັບຄົນດຽວກັນ: ແຕ່ລະຄູ່ (ຜູ້ປະເມີນ, ຟອມ) ເປັນ 1 ລາຍການ. ແຖວທີ່ HR ເລືອກເອງຊະນະ; ບໍ່ມີ = ຕາມໂຄງສ້າງ
function pairsOf(X, r, e, f) {
  const rows = X.db.peers.filter(p => p.round === r.id && p.emp === e.code && (p.form || 3) === f), out = [], seen = new Set();
  const add = (by, fid) => { const k = by + '|' + fid; if (!seen.has(k)) { seen.add(k); out.push({ by, fid }); } };
  if (rows.length) for (const p of rows) add(p.by, f === 1 ? ovId(e) : (p.fid && X.cfg.forms.some(x => x.id === p.fid) ? p.fid : defaultFormId(X, e, f)));
  else for (const by of defaultRaters(X, e, f)) add(by, defaultFormId(X, e, f));
  return out;
}
const evaluators = (X, r, e, f) => [...new Set(pairsOf(X, r, e, f).map(p => p.by))];
function canEval(X, u, form, e, r) {
  return [1, 2, 3, 4].includes(form) && evaluators(X, r, e, form).includes(u.code);
}
function cleanAns(X, form, e, k, a, fid) {
  const g = X.cfg.groups[e.group];
  const r100 = (arr, n) => {
    if (!Array.isArray(arr) || arr.length !== n || !arr.every(v => typeof v === 'number' && v >= 0 && v <= 100))
      throw E('ກະລຸນາໃສ່ % (0–100) ໃຫ້ຄົບທຸກຂໍ້');
    return arr;
  };
  const txt = v => String(v || '').slice(0, 2000);
  if (form === 1) {
    const i = a.i;
    if (!Array.isArray(i) || i.length !== k.items.length || !i.every(v => typeof v === 'number' && v >= 0 && v <= 100))
      throw E('ກະລຸນາໃສ່ % ບັນລຸ (0–100) ທຸກຕົວຊີ້ວັດ');
    return { i, iii: r100(a.iii, g.iii.length), iv: r100(a.iv || [], g.w[3] ? g.iv.length : 0), sac: g.split.sac ? r100([a.sac], 1)[0] : null, str: txt(a.str), imp: txt(a.imp), cmt: txt(a.cmt) };
  }
  const F = formOf(X, fid);
  return { f: F.id, v: r100(a.v, F.items.length), w: F.items.map(it => it.w), note: txt(a.note) };
}
// ຟອມ 2 = ຫົວໜ້າສາຍງານປະເມີນ, 3 = ເພື່ອນ, 4 = ລູກນ້ອງປະເມີນຫົວໜ້າ — ແຕ່ລະກຸ່ມເລືອກຟອມຈາກຄັງຟອມ
const FORM_KIND = { 2: 'sup', 3: 'peer', 4: 'team' };
const KIND_NUM = { sup: 2, peer: 3, team: 4 };
function formOf(X, fid) {
  const F = X.cfg.forms.find(f => f.id === fid);
  if (!F || !F.items.length) throw E('ກຸ່ມນີ້ຍັງບໍ່ໄດ້ເລືອກຟອມ — ໃຫ້ HR ເລືອກໃນ ໜ້າ HR › ຟອມ');
  return F;
}
function answerSubmit(X, u, req) {
  const r = X.openRound();
  if (!r || r.status !== 'eval') throw E('ຍັງບໍ່ເປີດໃຫ້ປະເມີນ');
  const form = Number(req.form), e = X.by(req.emp);
  if (!X.evaluated(e)) throw E('ບໍ່ພົບຜູ້ຖືກປະເມີນ');
  X.need(canEval(X, u, form, e, r));
  const k = X.kpi(r.id, e.code);
  if (form === 1 && (!k || k.status !== 'ok')) throw E('KPI ຂອງຄົນນີ້ຍັງບໍ່ໄດ້ອະນຸມັດ');
  let fid = '';
  if (form > 1) {
    const mine = pairsOf(X, r, e, form).filter(p => p.by === u.code);
    fid = String(req.fid || '') || (mine.length === 1 ? mine[0].fid : '');
    if (!fid) throw E('ກະລຸນາເລືອກຟອມ');
    if (!mine.some(p => p.fid === fid)) throw E(NOPERM);
  }
  const ans = cleanAns(X, form, e, k, req.ans || {}, fid);
  const prev = X.db.answers.find(a => a.round === r.id && a.form === form && a.emp === e.code && a.by === u.code && (form === 1 || (a.ans && a.ans.f === fid)));
  if (prev && prev.status === 'sub') throw E('ທ່ານສົ່ງຟອມນີ້ແລ້ວ');
  if (prev) Object.assign(prev, { ans, status: 'sub', at: X.now });
  else X.db.answers.push({ id: X.store.uuid(), round: r.id, form, emp: e.code, by: u.code, ans, status: 'sub', at: X.now });
  X.ch.add('answers');
}
function answerReopen(X, u, req) {
  X.need(X.can(u, 'progress'));
  const a = X.db.answers.find(x => x.id === req.id);
  if (!a) throw E('ບໍ່ພົບຟອມ');
  const r = X.db.rounds.find(x => x.id === a.round);
  if (!r || r.status !== 'eval') throw E('ເປີດຄືນໄດ້ສະເພາະຕອນຮອບກຳລັງປະເມີນ');
  a.status = 'open'; X.ch.add('answers');
}

// ---------- results ----------
function result(X, r, e) {
  const k = X.kpi(r.id, e.code);
  const latest = f => { const l = X.subAns(r.id, f, e.code); return l.length ? l.reduce((a, b) => (a.at >= b.at ? a : b)).ans : null; };
  const p3 = pairsOf(X, r, e, 3);
  const a2 = X.subAns(r.id, 2, e.code), a3 = X.subAns(r.id, 3, e.code).filter(a => p3.some(p => p.by === a.by && p.fid === a.ans.f));
  const a4 = SC.hasSub(X.cfg, e.group) ? X.subAns(r.id, 4, e.code) : [];
  const f1 = k && k.status === 'ok' ? latest(1) : null;
  const sc = SC.score(X.cfg, e.group, k ? k.items : [], f1, a2.map(a => a.ans), a3.map(a => a.ans), a4.map(a => a.ans));
  sc.n = { peer: new Set(a3.map(a => a.by)).size, sub: new Set(a4.map(a => a.by)).size };       // ນັບເປັນຈຳນວນຄົນ (ບໍ່ແມ່ນຈຳນວນຟອມ) ເພື່ອປົກປິດຊື່
  return Object.assign({ emp: e.code, name: e.name, dept: e.dept, group: e.group, round: r.id, items: k ? k.items : [], f1, few: {} }, sc);
}
function mask(res) {
  const m = clone(res);
  for (const k of ['peer', 'sub']) if (m.n[k] === 1) { m.parts[k] = null; m.few[k] = true; }
  return m;
}

// ---------- round / staff / peers / config (HR) ----------
function roundCreate(X, u, req) {
  X.need(X.can(u, 'round'));
  if (X.openRound()) throw E('ຍັງມີຮອບທີ່ເປີດຢູ່ — ປິດກ່ອນຈຶ່ງສ້າງຮອບໃໝ່');
  const name = String(req.name || '').trim().slice(0, 60);
  if (!name) throw E('ກະລຸນາໃສ່ຊື່ຮອບ');
  const prev = X.db.rounds[X.db.rounds.length - 1];
  const r = { id: 'R' + X.now.toString(36), name, status: 'setup', at: X.now };
  X.db.rounds.push(r); X.ch.add('rounds');
  if (req.copyKpi && prev) {
    for (const k of X.db.kpi.filter(k => k.round === prev.id))
      X.db.kpi.push({ id: X.store.uuid(), round: r.id, emp: k.emp, items: clone(k.items), status: 'draft', hist: [] });
    X.ch.add('kpi');
  }
}
function roundStatus(X, u, req) {
  X.need(X.can(u, 'round'));
  const r = X.db.rounds.find(x => x.id === req.id);
  if (!r) throw E('ບໍ່ພົບຮອບ');
  if (!(ROUND_FLOW[r.status] || []).includes(req.status)) throw E('ປ່ຽນສະຖານະແບບນີ້ບໍ່ໄດ້');
  if (r.status === 'closed' && req.status === 'eval' && X.openRound()) throw E('ມີຮອບອື່ນເປີດຢູ່');
  r.status = req.status; X.ch.add('rounds');
  if (req.status === 'eval') autoPeers(X, r, false);
  if (req.status === 'closed') {
    const rows = X.active().filter(X.evaluated).map(e => {
      const x = result(X, r, e);
      return { round: r.id, emp: e.code, name: e.name, dept: e.dept, group: e.group, I: x.I, II: x.II, III: x.III, IV: x.IV, total: x.total, grade: x.grade };
    });
    X.db.results = X.db.results.filter(x => x.round !== r.id).concat(rows); X.ch.add('results');
  }
}
function cleanStaff(X, row, old) {
  const code = String(row.code || '').trim().toUpperCase();
  if (!/^[A-Z0-9_-]{1,20}$/.test(code)) throw E('ລະຫັດພະນັກງານ ຕ້ອງເປັນຕົວອັກສອນອັງກິດ ຫຼື ຕົວເລກ (ບໍ່ເກີນ 20 ຕົວ)');
  const name = String(row.name || '').trim().slice(0, 100);
  if (!name) throw E(`${code}: ກະລຸນາໃສ່ຊື່`);
  const group = String(row.group || '').trim();
  if (group && !X.cfg.groups[group]) throw E(`${code}: ກຸ່ມ KPI "${group}" ບໍ່ຖືກ`);
  const t = v => String(v || '').trim().slice(0, 100), up = v => t(v).toUpperCase();
  return Object.assign({ pin: '', fails: 0, lockUntil: 0 }, old || {}, {
    code, name, group, dept: t(row.dept), div: t(row.div), pos: t(row.pos), sup: up(row.sup), appr: up(row.appr),
    roles: (Array.isArray(row.roles) ? row.roles : String(row.roles || '').split(/[,\s]+/)).map(x => String(x).toUpperCase()).filter(x => X.db.roles.some(r => r.code === x)),
    active: row.active !== false && row.active !== 'false'
  });
}
function checkStaff(list, roles) {
  const by = new Map(list.map(s => [s.code, s]));
  if (by.size !== list.length) throw E('ມີລະຫັດພະນັກງານຊ້ຳກັນ');
  for (const s of list) {
    for (const f of ['sup', 'appr']) {
      if (!s[f]) continue;
      if (s[f] === s.code) throw E(`${s.code}: ເລືອກຕົນເອງເປັນ${f === 'sup' ? 'ຫົວໜ້າ' : 'ຜູ້ອະນຸມັດ'}ບໍ່ໄດ້`);
      if (!by.has(s[f])) throw E(`${s.code}: ບໍ່ພົບລະຫັດ ${s[f]}`);
    }
    let c = s, n = 0;
    while (c && c.sup) { c = by.get(c.sup); if (c === s || ++n > list.length) throw E(`${s.code}: ສາຍບັງຄັບບັນຊາ ເປັນວົງວຽນ`); }
  }
  if (!list.some(s => s.active !== false && ['roles', 'staff'].some(p => permsOf(s, roles).has(p))))
    throw E('ຕ້ອງມີຢ່າງໜ້ອຍ 1 ຄົນທີ່ໃຊ້ງານຢູ່ ທີ່ມີສິດ Admin ຫຼື HR (ຈັດການພະນັກງານ)');
}
function upsertStaff(X, u, rows) {
  const list = X.db.staff.slice(), canRoles = X.can(u, 'roles'), key = r => (r || []).slice().sort().join(',');
  for (const row of rows) {
    const code = String(row.code || '').trim().toUpperCase();
    const i = list.findIndex(s => s.code === code);
    const s = cleanStaff(X, row, i >= 0 ? list[i] : null);
    if (!canRoles && key(s.roles) !== key(i >= 0 ? list[i].roles : [])) throw E(code + ': ການປ່ຽນບົດບາດ ຕ້ອງມີສິດ "ກຳນົດສິດ"');
    if (i >= 0) list[i] = s; else list.push(s);
  }
  checkStaff(list, X.db.roles);
  X.db.staff = list; X.ch.add('staff');
}
function staffSave(X, u, req) { X.need(X.can(u, 'staff')); upsertStaff(X, u, [req.row || {}]); }
function staffImport(X, u, req) {
  X.need(X.can(u, 'staff'));
  if (!Array.isArray(req.rows) || !req.rows.length) throw E('ບໍ່ມີຂໍ້ມູນ');
  upsertStaff(X, u, req.rows);
}
// req = {code, pin} ຫຼື {list:[{code, pin}]} (ທັງຊຸດ ສຳເລັດ ຫຼື ລົ້ມເຫຼວພ້ອມກັນ)
function setPin(X, u, req) {
  X.need(X.can(u, 'staff'));
  for (const it of req.list || [req]) setOnePin(X, it);
}
function setOnePin(X, req) {
  const s = X.by(String(req.code || '').toUpperCase());
  if (!s) throw E('ບໍ່ພົບພະນັກງານ');
  if (!/^\d{4,6}$/.test(String(req.pin || ''))) throw E('PIN ຕ້ອງເປັນຕົວເລກ 4–6 ຕົວ');
  s.pin = X.store.hash(String(req.pin)); s.fails = 0; s.lockUntil = 0;
  X.db.sessions = X.db.sessions.filter(x => x.code !== s.code);
  X.ch.add('staff'); X.ch.add('sessions');
}
// req = {emp, peers} ຫຼື {list:[{emp, peers}]}
function peerSet(X, u, req) {
  X.need(X.can(u, 'peers'));
  const r = X.openRound();
  if (!r) throw E('ບໍ່ມີຮອບປະເມີນທີ່ເປີດຢູ່');
  for (const it of req.list || [req]) peerSetOne(X, r, it);
}
function peerSetOne(X, r, req) {
  const e = X.by(req.emp);
  if (!X.evaluated(e)) throw E('ບໍ່ພົບຜູ້ຖືກປະເມີນ');
  const peers = [...new Set((req.peers || []).map(String))];
  if (peers.length > 10) throw E('ເລືອກເພື່ອນໄດ້ບໍ່ເກີນ 10 ຄົນ');
  for (const c of peers) {
    const p = X.by(c);
    if (!p || p.active === false) throw E(`ບໍ່ພົບພະນັກງານ ${c}`);
    if (c === e.code) throw E('ເລືອກຕົນເອງເປັນເພື່ອນບໍ່ໄດ້');
    if (c === e.sup) throw E(`${p.name} ເປັນຫົວໜ້າໂດຍກົງ — ເລືອກເປັນເພື່ອນບໍ່ໄດ້`);
    if (p.sup === e.code) throw E(`${p.name} ເປັນລູກນ້ອງໂດຍກົງ — ເລືອກເປັນເພື່ອນບໍ່ໄດ້`);
  }
  X.db.peers = X.db.peers.filter(p => !(p.round === r.id && p.emp === e.code && (p.form || 3) === 3))
    .concat(peers.map(by => ({ round: r.id, emp: e.code, by, form: 3 })));
  X.ch.add('peers');
}
// req = {emp, form, by:[ລະຫັດ]} ຫຼື {list:[...]}. by ຫວ່າງ = ກັບໄປໃຊ້ຕາມໂຄງສ້າງ (ຟອມ 3: ບໍ່ມີເພື່ອນ). ຜິດ 1 ລາຍການ = ບໍ່ບັນທຶກຫຍັງ
// ແບ່ງເພື່ອນອັດຕະໂນມັດ: ແຕ່ລະຄົນຖືກປະເມີນໂດຍ peerCount ຄົນ. ຄົນທີ່ມີເພື່ອນຢູ່ແລ້ວ ເຕີມໃຫ້ຄົບ (reset = ລຶບເກົ່າທັງໝົດກ່ອນ).
// ເລືອກຄົນທີ່ປະເມີນຄົນອື່ນໜ້ອຍທີ່ສຸດກ່ອນ (ໃຫ້ສະເໝີກັນ), ຖ້າເທົ່າກັນ ເອົາຕ່າງພະແນກກ່ອນ, ແລ້ວສຸ່ມ. ຫ້າມ: ຕົນເອງ, ຫົວໜ້າໂດຍກົງ, ລູກນ້ອງໂດຍກົງ.
function autoPeers(X, r, reset) {
  const N = X.cfg.peerCount == null ? 4 : X.cfg.peerCount;
  if (!N) return;
  const f3 = p => p.round === r.id && (p.form || 3) === 3;
  if (reset) X.db.peers = X.db.peers.filter(p => !f3(p));
  const pool = X.active().filter(X.evaluated), load = {};
  for (const p of X.db.peers.filter(f3)) load[p.by] = (load[p.by] || 0) + 1;
  // ຮອບລະ 1 ເພື່ອນຕໍ່ຄົນ (ບໍ່ແມ່ນເຕີມໃຫ້ຄົບຄົນດຽວກ່ອນ) ເພື່ອໃຫ້ພາລະປະເມີນສະເໝີກັນ
  for (let round = 0; round < N; round++) {
    for (const e of pool.slice().sort(() => Math.random() - 0.5)) {
      const have = X.db.peers.filter(p => f3(p) && p.emp === e.code).map(p => p.by);
      if (have.length >= N) continue;
      const c = pool.filter(p => p.code !== e.code && p.code !== e.sup && p.sup !== e.code && !have.includes(p.code))
        .map(p => ({ code: p.code, k: [load[p.code] || 0, p.dept === e.dept ? 1 : 0, Math.random()] }))
        .sort((a, b) => a.k[0] - b.k[0] || a.k[1] - b.k[1] || a.k[2] - b.k[2]);
      if (!c.length) continue;
      X.db.peers.push({ round: r.id, emp: e.code, by: c[0].code, form: 3 }); load[c[0].code] = (load[c[0].code] || 0) + 1;
    }
  }
  X.ch.add('peers');
}
function peersAuto(X, u, req) {
  X.need(X.can(u, 'peers'));
  const r = X.openRound();
  if (!r) throw E('ບໍ່ມີຮອບປະເມີນທີ່ເປີດຢູ່');
  autoPeers(X, r, !!req.reset);
}
function peerCountSet(X, u, req) {
  X.need(X.can(u, 'config') || X.can(u, 'peers'));
  const n = Number(req.n);
  if (!Number.isInteger(n) || n < 0 || n > 10) throw E('ຈຳນວນເພື່ອນຕ້ອງເປັນເລກ 0–10');
  const cfg = clone(X.cfg); cfg.peerCount = n;
  X.db.config = cfg; X.cfg = cfg; X.ch.add('config');
}
function assignSet(X, u, req) {
  X.need(X.can(u, 'peers'));
  const r = X.openRound();
  if (!r) throw E('ບໍ່ມີຮອບປະເມີນທີ່ເປີດຢູ່');
  for (const it of req.list || [req]) assignOne(X, r, it);
}
function assignOne(X, r, req) {
  const e = X.by(req.emp), form = Number(req.form);
  if (!X.evaluated(e)) throw E('ບໍ່ພົບຜູ້ຖືກປະເມີນ');
  if (![1, 2, 3, 4].includes(form)) throw E('ບໍ່ຮູ້ຈັກຟອມນີ້');
  if (form === 3) return peerSetOne(X, r, { emp: req.emp, peers: req.by });
  const by = [...new Set((req.by || []).map(String))];
  if (form < 3 && by.length > 1) throw E('ຟອມນີ້ມີຜູ້ປະເມີນໄດ້ 1 ຄົນ');
  if (form === 4 && by.length && !SC.hasSub(X.cfg, e.group)) throw E('ກຸ່ມນີ້ບໍ່ມີຟອມລູກນ້ອງປະເມີນຫົວໜ້າ');
  if (by.length > 20) throw E('ເລືອກໄດ້ບໍ່ເກີນ 20 ຄົນ');
  for (const c of by) {
    const p = X.by(c);
    if (!p || p.active === false) throw E(`ບໍ່ພົບພະນັກງານ ${c}`);
    if (c === e.code) throw E('ເລືອກຕົນເອງເປັນຜູ້ປະເມີນບໍ່ໄດ້');
  }
  X.db.peers = X.db.peers.filter(p => !(p.round === r.id && p.emp === e.code && (p.form || 3) === form))
    .concat(by.map(c => ({ round: r.id, emp: e.code, by: c, form })));
  X.ch.add('peers');
}
// ເລືອກຟອມລາຍຄົນ (ທັບຟອມຂອງກຸ່ມ): cfg.pf[ລະຫັດ][sup|peer|team] = ລະຫັດຟອມ; fid ຫວ່າງ = ກັບໄປໃຊ້ຟອມຂອງກຸ່ມ
function setPf(X, emp, kind, fid) {
  const cfg = clone(X.cfg); cfg.pf = cfg.pf || {};
  if (fid) {
    const F = cfg.forms.find(f => f.id === fid);
    if (!F || F.kind !== kind) throw E('ຟອມທີ່ເລືອກບໍ່ຖືກປະເພດ');
    (cfg.pf[emp] = cfg.pf[emp] || {})[kind] = fid;
  } else if (cfg.pf[emp]) {
    delete cfg.pf[emp][kind];
    if (!Object.keys(cfg.pf[emp]).length) delete cfg.pf[emp];
  }
  X.db.config = cfg; X.cfg = cfg; X.ch.add('config');
}
// ມອບໝາຍອິດສະ: ເລືອກຟອມ ແລ້ວບອກວ່າ "ຜູ້ປະເມີນຄົນນີ້ ປະເມີນຄົນເຫຼົ່ານີ້" ຫຼື "ຄົນຖືກປະເມີນຄົນນີ້ ຖືກປະເມີນໂດຍຄົນເຫຼົ່ານີ້".
// ປະເພດຂອງຟອມ (ຫົວໜ້າ/ເພື່ອນ/ລູກນ້ອງ) ກຳນົດວ່າຄະແນນໄປຢູ່ສ່ວນໃດຂອງດ້ານ II. ລຳດັບ: ຜູ້ປະເມີນ [(by, fid)] ຕໍ່ (ຄົນຖືກປະເມີນ, ຟອມ) ຖືກຂຽນເປັນແຖວຊັດເຈນ.
// req = {mode: 'rater'|'emp', who, fid, others:[ລະຫັດ]}  — others ທີ່ຕິກໄວ້ = ທີ່ຈະໃຊ້ຟອມນີ້; ຄົນທີ່ເຄີຍໃຊ້ຟອມນີ້ແລ້ວບໍ່ຕິກ = ເອົາອອກ
function evalSet(X, u, req) {
  X.need(X.can(u, 'peers'));
  const r = X.openRound();
  if (!r) throw E('ບໍ່ມີຮອບປະເມີນທີ່ເປີດຢູ່');
  const F = String(req.fid || '').startsWith('overall') ? { id: String(req.fid), kind: 'overall' } : X.cfg.forms.find(f => f.id === String(req.fid || ''));
  if (!F) throw E('ກະລຸນາເລືອກຟອມ');
  const form = F.kind === 'overall' ? 1 : KIND_NUM[F.kind], who = X.by(String(req.who || '')), others = [...new Set((req.others || []).map(String))];
  if (!who || who.active === false) throw E('ບໍ່ພົບພະນັກງານ');
  for (const c of others) {
    const p = X.by(c);
    if (!p || p.active === false) throw E(`ບໍ່ພົບພະນັກງານ ${c}`);
    if (c === who.code) throw E('ເລືອກຕົນເອງບໍ່ໄດ້');
  }
  const byRater = req.mode === 'rater';
  if (!byRater && !X.evaluated(who)) throw E('ຄົນນີ້ບໍ່ຖືກປະເມີນ (ບໍ່ມີກຸ່ມ KPI)');
  if (byRater) for (const c of others) if (!X.evaluated(X.by(c))) throw E(`${X.by(c).name}: ບໍ່ຖືກປະເມີນ (ບໍ່ມີກຸ່ມ KPI)`);
  const next = new Map();
  for (const e of byRater ? X.active().filter(X.evaluated) : [who]) {
    const fidE = F.kind === 'overall' ? ovId(e) : F.id;
    if (F.kind === 'overall' && F.id !== 'overall' && F.id !== fidE && (!byRater || others.includes(e.code) || pairsOf(X, r, e, form).some(p => p.by === who.code))) throw E(`${e.name}: ໄຟລ໌ KPI ນີ້ເປັນຂອງກຸ່ມອື່ນ`);
    const keep = pairsOf(X, r, e, form);
    let list;
    if (byRater) {                                       // ຜູ້ປະເມີນຄົນນີ້ + ຟອມນີ້ ກັບຄົນ e: ເພີ່ມ ຫຼື ເອົາອອກ. ຟອມອື່ນຂອງລາວ ບໍ່ຖືກແຕະ
      const has = keep.some(p => p.by === who.code && p.fid === fidE), want = others.includes(e.code);
      if (want === has) continue;                                                                  // ບໍ່ມີຫຍັງປ່ຽນ
      list = want ? (form === 1 ? [] : keep).concat({ by: who.code, fid: fidE }) : keep.filter(p => !(p.by === who.code && p.fid === fidE));
    } else {                                             // ຄົນຖືກປະເມີນຄົນນີ້ + ຟອມນີ້: ຜູ້ປະເມີນທີ່ຕິກ = ຊຸດໃໝ່ຂອງຟອມນີ້. ຟອມອື່ນ ບໍ່ຖືກແຕະ
      list = (form === 1 ? [] : keep.filter(p => p.fid !== fidE)).concat(others.map(by => ({ by, fid: fidE })));
      if (form === 1 && !others.length) list = keep.filter(p => p.fid !== fidE);
    }
    if (list.some(p => p.by === e.code)) throw E('ເລືອກຕົນເອງເປັນຜູ້ປະເມີນບໍ່ໄດ້');
    if (form === 4 && list.length && !SC.hasSub(X.cfg, e.group)) throw E(`${e.name}: ກຸ່ມນີ້ບໍ່ນັບຄະແນນຈາກລູກນ້ອງ — ໃຊ້ຟອມລູກນ້ອງບໍ່ໄດ້`);
    if (form === 1 && list.length > 1) throw E(`${e.name}: ປະເມີນລວມ ມີຜູ້ປະເມີນໄດ້ 1 ຄົນ`);
    if (list.length > 40) throw E('ເລືອກໄດ້ບໍ່ເກີນ 40 ລາຍການຕໍ່ຄົນ');
    next.set(e.code, list);
  }
  X.db.peers = X.db.peers.filter(p => !(p.round === r.id && next.has(p.emp) && (p.form || 3) === form))
    .concat([...next].flatMap(([emp, list]) => list.map(p => ({ round: r.id, emp, by: p.by, form, fid: p.fid }))));
  X.ch.add('peers');
}
// ມອບໝາຍແບບງ່າຍ: ຕິກ "ໃຜຖືກປະເມີນ" + "ຟອມ (ຫຼາຍອັນ)" + "ຜູ້ປະເມີນ" ແລ້ວເພີ່ມທຸກຄູ່ພ້ອມກັນ (ຫຼື ເອົາອອກ). ບໍ່ແຕະລາຍການອື່ນ.
// req = {emps:[ລະຫັດ], fids:[ລະຫັດຟອມ | 'overall'], raters:[ລະຫັດ], remove?:true}
function evalAdd(X, u, req) {
  X.need(X.can(u, 'peers'));
  const r = X.openRound();
  if (!r) throw E('ບໍ່ມີຮອບປະເມີນທີ່ເປີດຢູ່');
  const uniq = a => [...new Set((a || []).map(String))];
  const emps = uniq(req.emps), raters = uniq(req.raters), fids = uniq(req.fids);
  if (!emps.length || !raters.length || !fids.length) throw E('ກະລຸນາເລືອກຄົນຖືກປະເມີນ, ຟອມ ແລະ ຜູ້ປະເມີນ ໃຫ້ຄົບ');
  for (const c of raters) { const p = X.by(c); if (!p || p.active === false) throw E(`ບໍ່ພົບພະນັກງານ ${c}`); }
  for (const c of emps) if (!X.evaluated(X.by(c))) throw E(`${(X.by(c) || { name: c }).name}: ບໍ່ຖືກປະເມີນ (ບໍ່ມີກຸ່ມ KPI)`);
  const forms = fids.map(id => id.startsWith('overall') ? { id, num: 1 } : (() => { const F = X.cfg.forms.find(f => f.id === id); if (!F) throw E('ບໍ່ພົບຟອມ'); return { id, num: KIND_NUM[F.kind] }; })());
  const remove = !!req.remove, next = new Map();
  for (const eCode of emps) {
    const e = X.by(eCode);
    for (const num of new Set(forms.map(f => f.num))) {
      let list = pairsOf(X, r, e, num);
      for (const F of forms.filter(f => f.num === num)) {
        const fidE = num === 1 ? ovId(e) : F.id;
        if (num === 1 && F.id !== 'overall' && F.id !== fidE) throw E(`${e.name}: ໄຟລ໌ KPI ນີ້ເປັນຂອງກຸ່ມອື່ນ`);
        const mine = raters.filter(c => c !== e.code);                                   // ຕົນເອງບໍ່ປະເມີນຕົນເອງ — ຂ້າມ
        if (remove) list = list.filter(p => !(p.fid === fidE && mine.includes(p.by)));
        else {
          if (num === 1) { if (mine.length > 1) throw E('ປະເມີນລວມ ມີຜູ້ປະເມີນໄດ້ 1 ຄົນ'); if (mine.length) list = mine.map(by => ({ by, fid: fidE })); }
          else for (const by of mine) if (!list.some(p => p.by === by && p.fid === fidE)) list.push({ by, fid: fidE });
        }
      }
      if (num === 4 && list.length && !SC.hasSub(X.cfg, e.group)) throw E(`${e.name}: ກຸ່ມນີ້ບໍ່ນັບຄະແນນຈາກລູກນ້ອງ — ໃຊ້ຟອມລູກນ້ອງບໍ່ໄດ້`);
      if (list.length > 40) throw E('ເລືອກໄດ້ບໍ່ເກີນ 40 ລາຍການຕໍ່ຄົນ');
      next.set(e.code + '|' + num, { emp: e.code, num, list });
    }
  }
  X.db.peers = X.db.peers.filter(p => !(p.round === r.id && next.has(p.emp + '|' + (p.form || 3))))
    .concat([...next.values()].flatMap(x => x.list.map(p => ({ round: r.id, emp: x.emp, by: p.by, form: x.num, fid: p.fid }))));
  X.ch.add('peers');
}
// ຫົວໜ້າ → ເລືອກພະນັກງານທີ່ຈະປະເມີນ → ເລືອກຟອມ. ຄົນທີ່ຕິກ ຈະມີຫົວໜ້າຄົນນີ້ (ປະເມີນລວມ + ຟອມຫົວໜ້າສາຍງານ); ຄົນທີ່ເຄີຍຢູ່ໃຕ້ ແລ້ວບໍ່ຕິກ = ເອົາອອກ
// req = {head, emps:[ລະຫັດ], fid}
function workHead(X, u, req) {
  X.need(X.can(u, 'peers') && X.can(u, 'staff'));
  const head = X.by(String(req.head || '')), emps = [...new Set((req.emps || []).map(String))];
  if (!head || head.active === false) throw E('ບໍ່ພົບຫົວໜ້າ');
  const list = X.db.staff.map(s => Object.assign({}, s));
  for (const c of emps) if (c === head.code || !list.find(s => s.code === c && s.active !== false)) throw E(c === head.code ? 'ເລືອກຕົນເອງບໍ່ໄດ້' : `ບໍ່ພົບພະນັກງານ ${c}`);
  for (const s of list) {
    if (emps.includes(s.code)) s.sup = head.code;
    else if (s.sup === head.code) s.sup = '';
  }
  checkStaff(list, X.db.roles);
  X.db.staff = list; X.ch.add('staff');
  const r = X.openRound();
  if (r) {   // ຜູ້ປະເມີນ ຟອມ 1 ແລະ 2 ກັບມາເປັນຫົວໜ້າໂດຍກົງ
    X.db.peers = X.db.peers.filter(p => !(p.round === r.id && emps.includes(p.emp) && [1, 2].includes(p.form || 3)));
    X.ch.add('peers');
  }
  for (const c of emps) if (X.evaluated(X.by(c))) setPf(X, c, 'sup', String(req.fid || ''));
}
function configSave(X, u, req) {
  X.need(X.can(u, 'config'));
  if (X.db.rounds.some(r => r.status === 'eval')) throw E('ກຳລັງປະເມີນຢູ່ — ແກ້ການຕັ້ງຄ່າບໍ່ໄດ້');
  const n = req.config || {}, cfg = clone(X.cfg), strs = a => (Array.isArray(a) ? a : []).map(s => String(s).trim()).filter(Boolean);
  const items = a => (Array.isArray(a) ? a : []).map(o => ({ t: String(o.t || '').trim().slice(0, 300), u: String(o.u || '%').trim().slice(0, 20) || '%', tg: String(o.tg == null ? '' : o.tg).trim().slice(0, 40), w: Number(o.w) }))
    .filter(o => o.t || o.w);
  for (const [k, g] of Object.entries(cfg.groups)) {
    const ng = (n.groups || {})[k]; if (!ng) continue;
    if (ng.w) g.w = ng.w.map(Number);
    if (ng.split) for (const s of ['sup', 'sub', 'peer', 'sac']) g.split[s] = Number(ng.split[s]) || 0;
    if (ng.iii) g.iii = items(ng.iii);
    if (ng.iv) g.iv = items(ng.iv);
    if (ng.fs) g.fs = { sup: String(ng.fs.sup || ''), peer: String(ng.fs.peer || ''), team: String(ng.fs.team || '') };
    if (ng.iiName) g.iiName = String(ng.iiName);
  }
  if (Array.isArray(n.forms)) cfg.forms = n.forms.slice(0, 60).map(f => ({ id: String(f.id || '').slice(0, 40), name: String(f.name || '').trim().slice(0, 120), kind: f.kind, items: items(f.items).slice(0, 60) }));
  if (Array.isArray(n.forms)) {
    const r = X.openRound(), gone = X.cfg.forms.filter(f => !cfg.forms.some(x => x.id === f.id));
    for (const f of gone) if (r && X.db.peers.some(p => p.round === r.id && p.fid === f.id)) throw E(`ຟອມ "${f.name}" ຖືກມອບໝາຍໃຫ້ຄົນໃນຮອບນີ້ຢູ່ — ລຶບບໍ່ໄດ້`);
  }
  if (n.iTemplate) cfg.iTemplate = strs(n.iTemplate);
  if (n.orgName != null) cfg.orgName = String(n.orgName).trim().slice(0, 120);
  const errs = SC.validateConfig(cfg);
  if (errs.length) throw E(errs.join('\n'));
  if (JSON.stringify(cfg).length > 45000) throw E('ການຕັ້ງຄ່າໃຫຍ່ເກີນໄປ — ລຶບຟອມທີ່ບໍ່ໃຊ້ອອກ');
  X.db.config = cfg; X.cfg = cfg; X.ch.add('config');
}
function roleSave(X, u, req) {
  X.need(X.can(u, 'roles'));
  const r = req.role || {}, code = String(r.code || '').trim().toUpperCase();
  if (!/^[A-Z0-9_]{2,20}$/.test(code)) throw E('ລະຫັດບົດບາດ ຕ້ອງເປັນຕົວອັກສອນອັງກິດ ຫຼື ຕົວເລກ 2–20 ຕົວ');
  if (code === 'ADMIN') throw E('ບົດບາດ Admin ມີທຸກສິດສະເໝີ — ແກ້ໄຂບໍ່ໄດ້');
  const name = String(r.name || '').trim().slice(0, 60);
  if (!name) throw E('ກະລຸນາໃສ່ຊື່ບົດບາດ');
  const row = { code, name, perms: [...new Set((r.perms || []).filter(p => PERMS.includes(p)))] };
  const i = X.db.roles.findIndex(x => x.code === code), next = X.db.roles.slice();
  if (i >= 0) next[i] = row; else next.push(row);
  checkStaff(X.db.staff, next);
  X.db.roles = next; X.ch.add('roles');
}
function roleDelete(X, u, req) {
  X.need(X.can(u, 'roles'));
  const code = String(req.code || '').toUpperCase();
  if (code === 'ADMIN') throw E('ລຶບບົດບາດ Admin ບໍ່ໄດ້');
  if (!X.db.roles.some(r => r.code === code)) throw E('ບໍ່ພົບບົດບາດ');
  if (X.db.staff.some(s => (s.roles || []).includes(code))) throw E('ຍັງມີພະນັກງານໃຊ້ບົດບາດນີ້ — ເອົາອອກຈາກພະນັກງານກ່ອນ');
  X.db.roles = X.db.roles.filter(r => r.code !== code); X.ch.add('roles');
}
function logout(X, u, req) { X.db.sessions = X.db.sessions.filter(s => s.t !== req.t); X.ch.add('sessions'); }

// ---------- boot: ທຸກຢ່າງທີ່ຜູ້ໃຊ້ຄົນນີ້ມີສິດເຫັນ ----------
function pub(s, full) {
  const p = { code: s.code, name: s.name, dept: s.dept, div: s.div, pos: s.pos, group: s.group, sup: s.sup };
  if (full) Object.assign(p, { appr: s.appr, roles: s.roles || [], active: s.active !== false, hasPin: !!s.pin });
  return p;
}
function canSeeKpi(X, u, k) {
  const e = X.by(k.emp);
  if (!e) return false;
  return X.can(u, 'kpiReview') || X.can(u, 'results') || (k.emp === u.code && !['draft', 'hr'].includes(k.status)) || e.sup === u.code || X.owner(e) === u.code ||
    (X.approverOf(e) === u.code && ['appr', 'pres', 'ok'].includes(k.status)) ||
    (X.can(u, 'kpiFinal') && ['pres', 'ok'].includes(k.status));
}
function duties(X, u, r) {
  const D = [];
  if (!r || !(r.status === 'setup' || r.status === 'eval')) return D;
  const subs = X.active().filter(X.evaluated).filter(e => X.owner(e) === u.code);
  for (const e of subs) { const k = X.kpi(r.id, e.code); D.push({ kind: 'kpiSet', emp: e.code, status: k ? k.status : 'none', done: !!k && k.status !== 'draft' }); }
  const own = X.kpi(r.id, u.code);
  if (own && own.status === 'ack') D.push({ kind: 'kpiAck', emp: u.code, done: false });
  for (const k of X.db.kpi.filter(k => k.round === r.id)) {
    const e = X.by(k.emp); if (!X.evaluated(e)) continue;
    if (k.status === 'hr' && X.can(u, 'kpiReview')) D.push({ kind: 'kpiHr', emp: e.code, done: false });
    if (k.status === 'appr' && X.approverOf(e) === u.code) D.push({ kind: 'kpiAppr', emp: e.code, done: false });
    if (k.status === 'pres' && X.can(u, 'kpiFinal')) D.push({ kind: 'kpiPres', emp: e.code, done: false });
  }
  {   // ຟອມທີ່ຖືກມອບໝາຍ ສະແດງແຕ່ໄລຍະຕັ້ງ KPI (soon = ຍັງສົ່ງບໍ່ໄດ້ ຈົນກວ່າ HR ຈະເປີດຮອບປະເມີນ)
    const mine = (f, emp, fid) => X.db.answers.some(a => a.round === r.id && a.form === f && a.emp === emp && a.by === u.code && a.status === 'sub' && (f === 1 || (a.ans && a.ans.f === fid)));
    for (const e of X.active().filter(X.evaluated)) for (const f of [1, 2, 3, 4]) for (const p of pairsOf(X, r, e, f).filter(p => p.by === u.code)) {
      const d = { kind: 'f' + f, emp: e.code, done: mine(f, e.code, p.fid) };
      if (r.status === 'setup') d.soon = true;
      if (f > 1) d.fid = p.fid;
      if (f === 1) { const k = X.kpi(r.id, e.code); d.blocked = !(k && k.status === 'ok'); }
      D.push(d);
    }
  }
  return D;
}
function boot(X, u, req) {
  const r = X.round(req.round), P = X.perms(u), full = P.has('staff') || P.has('roles');
  const hr = ['progress', 'peers', 'staff', 'round'].some(p => P.has(p));
  const evals = X.active().filter(X.evaluated);
  let results = [];
  if (r && P.has('results')) results = evals.map(e => result(X, r, e));
  else if (r && r.status === 'published')
    results = evals.filter(e => e.code === u.code || e.sup === u.code || X.owner(e) === u.code).map(e => mask(result(X, r, e)));
  const out = {
    me: Object.assign(pub(u, true), { perms: [...P], own: X.owner(u) }), staff: (full ? X.db.staff : X.active()).map(s => Object.assign(pub(s, full), { own: X.owner(s) })), config: X.cfg,
    roles: X.db.roles,
    rounds: X.db.rounds, round: r,
    kpi: r ? X.db.kpi.filter(k => k.round === r.id && canSeeKpi(X, u, k)) : [],
    duties: duties(X, u, r),
    answersMine: r ? X.db.answers.filter(a => a.round === r.id && a.by === u.code) : [],
    results, approvers: {}, hr: null
  };
  for (const k of out.kpi) { const e = X.by(k.emp); out.approvers[k.emp] = e ? X.approverOf(e) : null; }
  if (hr && r) {
    out.hr = {
      peers: X.db.peers.filter(p => p.round === r.id && (p.form || 3) === 3),
      assign: evals.map(e => {
        const f = {}, custom = {};
        for (const n of [1, 2, 3, 4]) { f[n] = evaluators(X, r, e, n); custom[n] = X.db.peers.some(p => p.round === r.id && p.emp === e.code && (p.form || 3) === n); }
        return { emp: e.code, f, custom };
      }),
      evals: evals.flatMap(e => [1, 2, 3, 4].flatMap(n => pairsOf(X, r, e, n).map(p => ({ emp: e.code, by: p.by, form: n, fid: p.fid })))),
      answers: !P.has('progress') ? [] : X.db.answers.filter(a => a.round === r.id).map(a => ({ id: a.id, form: a.form, emp: a.emp, by: a.by, status: a.status, at: a.at })),
      progress: evals.map(e => {
        const p3 = pairsOf(X, r, e, 3);
        const k = X.kpi(r.id, e.code);
        return {
          emp: e.code, kpi: k ? k.status : 'none',
          f1: X.subAns(r.id, 1, e.code).length > 0, f2: X.subAns(r.id, 2, e.code).length > 0,
          f3: { done: X.subAns(r.id, 3, e.code).filter(a => p3.some(p => p.by === a.by && p.fid === a.ans.f)).length, of: p3.length },
          f4: SC.hasSub(X.cfg, e.group) ? { done: X.subAns(r.id, 4, e.code).length, of: pairsOf(X, r, e, 4).length } : null,
          noSup: !evaluators(X, r, e, 1).length
        };
      })
    };
  }
  return out;
}

const ACTIONS = {
  boot: () => { }, logout, kpiSave, kpiSubmit, kpiAck, kpiHr, kpiAppr, kpiPres, kpiUnlock,
  answerSubmit, answerReopen, staffSave, staffImport, setPin, roundCreate, roundStatus, peerSet, assignSet, workHead, evalSet, evalAdd, peersAuto, peerCountSet, configSave, roleSave, roleDelete
};

if (typeof module !== 'undefined') module.exports = { handle };
