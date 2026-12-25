// UI (vanilla JS). ທຸກຂໍ້ມູນມາຈາກ boot ທີ່ server ກັ່ນຕອງສິດແລ້ວ — UI ບໍ່ຕັດສິນສິດເອງ.
(() => {
  const LSG = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const LSS = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* private mode */ } };
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const f1d = x => (x == null ? '—' : (Math.round(x * 10) / 10).toFixed(1));
  const p2 = n => String(n).padStart(2, '0');
  const fdate = ms => { if (!ms) return ''; const d = new Date(ms); return `${p2(d.getDate())}/${p2(d.getMonth() + 1)}/${d.getFullYear()} ${p2(d.getHours())}:${p2(d.getMinutes())}`; };

  const A = { mode: LSG('kpi_mode'), api: LSG('kpi_api'), B: null, store: null, busy: false, roundSel: null, after: null, hrQ: '', hrDept: '', hrTodo: false, pins: null, imp: null };
  const tokKey = () => 'kpi_token_' + A.mode;

  const KPI_ST = {
    none: ['ຍັງບໍ່ມີ KPI', 'grey'], draft: ['ຍັງບໍ່ມີ KPI', 'grey'], ok: ['ມີ KPI ແລ້ວ', 'ok']
  };
  const ROUND_ST = { setup: 'ໄລຍະກະກຽມ', eval: 'ໄລຍະປະເມີນ', closed: 'ປິດຮອບແລ້ວ', published: 'ປະກາດຜົນແລ້ວ' };
  const FORM_NAME = { 1: 'ປະເມີນລວມ', 2: 'ປະເມີນດ້ານ II', 3: 'ເພື່ອນປະເມີນ', 4: 'ລູກນ້ອງປະເມີນຫົວໜ້າ', 5: 'ປະເມີນປະຈຳປີ' };
  // ຄົນທີ່ໃຊ້ຟອມ KPI ລວມ (yearOnly): ຄະແນນເພື່ອນ ສະແດງເປັນຄະແນນເຕັມ 5 (100% = 5) ໃຫ້ຄືກັບຟອມນັ້ນ
  const p5 = v => yearPlus([], v).pt.toFixed(2), isY = emp => !!(A.B.results.find(x => x.emp === emp) || {}).yearOnly;
  const pT = (r, v) => (v == null ? '—' : r && r.yearOnly ? p5(v) + '/5' : f1d(v) + '%');
  const scT = (form, sc, y) => (form === 3 && y ? p5(sc) + '/5' : form === 5 ? sc.toFixed(2) + '/5 · ' + yearLv(sc) : f1d(sc) + '%');   // ຟອມປະຈຳປີ ເປັນ 1–5 ບໍ່ແມ່ນ %
  const ROLE_T = { ADMIN: 'Admin', HR: 'HR', PRESIDENT: 'ປະທານ' };
  const PERM_T = {
    staff: ['ຈັດການພະນັກງານ ແລະ PIN', 'ເພີ່ມ/ແກ້ລາຍຊື່, ນຳເຂົ້າຈາກ Excel, ຕັ້ງ PIN'],
    roles: ['ກຳນົດສິດ ແລະ ບົດບາດ', 'ສ້າງບົດບາດ, ເລືອກສິດ, ມອບບົດບາດໃຫ້ພະນັກງານ'],
    round: ['ຈັດການຮອບປະເມີນ', 'ສ້າງຮອບ, ເປີດປະເມີນ, ປິດຮອບ, ປະກາດຜົນ'],
    peers: ['ກຳນົດໃຜປະເມີນໃຜ', 'ເລືອກວ່າໃຜຈະໃຫ້ຄະແນນແຕ່ລະຟອມ: ຫົວໜ້າ, ເພື່ອນ, ລູກນ້ອງ; ອັບໂຫລດ KPI ລາຍຄົນ'],
    config: ['ຕັ້ງຄ່ານ້ຳໜັກ ແລະ ຟອມ', 'ແກ້ນ້ຳໜັກ 4 ດ້ານ, ເພີ່ມ/ລຶບຟອມ, ເລືອກຟອມຂອງແຕ່ລະກຸ່ມ'],
    kpiReview: ['ອັບໂຫລດ KPI ລາຍຄົນ', 'ອັບໂຫລດໄຟລ໌ KPI ຂອງແຕ່ລະຄົນ, ເບິ່ງ KPI ທຸກຄົນ'],
    progress: ['ເບິ່ງຄວາມຄືບໜ້າ', 'ເຫັນວ່າໃຜກອກຟອມໃດແລ້ວ, ເປີດຟອມຄືນໃຫ້ແກ້'],
    results: ['ເບິ່ງຜົນທຸກຄົນ', 'ເບິ່ງຄະແນນ ແລະ ດາວໂຫຼດຜົນຂອງທຸກຄົນ']
  };
  const ICONS = {
    list: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4h6v3H9zM9 12h6M9 16h4"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M21.5 20a6 6 0 0 0-4-5.6"/>',
    pulse: '<path d="M22 12h-4l-3 8-6-16-3 8H2"/>',
    cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
    shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
    file: '<path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
    logout: '<path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 17l5-5-5-5M15 12H3"/>',
    print: '<path d="M6 9V3h12v6M6 18H4a1 1 0 0 1-1-1v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6a1 1 0 0 1-1 1h-2"/><rect x="6" y="14" width="12" height="7" rx="1"/>',
    down: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    go: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    send: '<path d="M21 3 10 14M21 3l-7 18-4-7-7-4z"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'
  };
  // ຮູບປະກອບເມືອງ ໃນແຖບຂ້າງ (ຕົກແຕ່ງເທົ່ານັ້ນ)
  const CITY_SVG = `<svg class="city" viewBox="0 0 312 330" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false"><defs>
    <linearGradient id="cg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#58c4d4"/><stop offset="1" stop-color="#1b7a8c"/></linearGradient>
    <linearGradient id="cg2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b7d96a"/><stop offset="1" stop-color="#4f9a55"/></linearGradient>
    <linearGradient id="cg3" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8fdad6"/><stop offset="1" stop-color="#2f9aa8"/></linearGradient>
    <linearGradient id="cw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#31a58f"/><stop offset="1" stop-color="#0d5a58"/></linearGradient>
    <g id="cityg"><path d="M-10 168 L58 148 L58 232 L-10 232Z" fill="#3a9a74"/><path d="M-10 190h68M-10 208h68" stroke="#7fd0a0" stroke-opacity=".5" stroke-width="3"/>
      <rect x="68" y="126" width="46" height="106" fill="url(#cg1)"/><path d="M76 138h30M76 152h30M76 166h30M76 180h30M76 194h30M76 208h30" stroke="#fff" stroke-opacity=".25" stroke-width="2"/>
      <rect x="120" y="66" width="30" height="166" fill="url(#cg2)"/><path d="M127 80v140M135 80v140M143 80v140" stroke="#fff" stroke-opacity=".18" stroke-width="1.5"/>
      <path d="M158 232V150L180 88 202 150V232Z" fill="url(#cg3)"/><path d="M180 100v132" stroke="#fff" stroke-opacity=".3" stroke-width="2"/>
      <rect x="208" y="146" width="36" height="86" fill="url(#cg1)"/><path d="M214 158h24M214 172h24M214 186h24M214 200h24" stroke="#fff" stroke-opacity=".25" stroke-width="2"/>
      <rect x="248" y="178" width="30" height="54" fill="#2c8f7d"/></g>
    <clipPath id="cwc"><rect x="0" y="232" width="312" height="120"/></clipPath></defs>
    <use href="#cityg"/><rect x="0" y="232" width="312" height="100" fill="url(#cw)"/><g clip-path="url(#cwc)"><use href="#cityg" transform="translate(0 464) scale(1 -1)" opacity=".26"/></g>
    <g fill="#1f6b4f"><path d="M262 232l12-56 12 56z"/><path d="M280 232l10-44 10 44z"/><path d="M246 232l9-38 9 38z"/><path d="M296 232l9-36 9 36z"/></g>
    <path d="M0 330C6 286 34 262 74 264 46 278 30 300 28 330Z" fill="#1b6650"/><path d="M0 330C14 300 24 290 46 286 30 304 26 318 26 330Z" fill="#2c8a68"/>
    <path d="M312 330C306 296 288 276 262 274 280 290 290 306 290 330Z" fill="#1b6650"/></svg>`;
  const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;
  // ຕົວອັກສອນທຳອິດຂອງຊື່: ຂ້າມຄຳນຳໜ້າ ແລະ ສະຣະນຳໜ້າ (ເ ແ ໂ ໃ ໄ) ເພື່ອໃຫ້ໄດ້ພະຍັນຊະນະ
  const initial = name => Array.from(String(name || '?').replace(/^(ທ່ານ ນາງ|ທ່ານ|ນາງ|ທ້າວ)\s+/, '').trim().replace(/^[ເແໂໃໄ]+/, ''))[0] || '?';
  const TICK_H = [55, 80, 45, 90, 70, 100, 60, 85, 50, 95, 65, 75, 88, 58];
  const ticks = frac => `<div class="ticks" aria-hidden="true">${TICK_H.map((h, i) => `<i class="${i < Math.round(frac * TICK_H.length) ? 'on' : ''}" style="height:${h}%"></i>`).join('')}</div>`;
  const stat = (label, icon, val, sub, frac) => `<div class="stat"><div class="top"><span>${label}</span><span class="ico">${ic(icon)}</span></div>
    <div class="val">${val}</div><div class="sub">${sub}</div>${frac == null ? '' : ticks(frac)}</div>`;

  const S = code => A.B.staff.find(s => s.code === code);
  const nm = code => { const s = code && S(code); return s ? s.name : (code || '—'); };
  const G = code => A.B.config.groups[code];
  const me = () => A.B.me;
  const can = p => (me().perms || []).includes(p);
  const roleName = c => ((A.B && A.B.roles || []).find(r => r.code === c) || {}).name || ROLE_T[c] || c;
  const ownerOf = e => (e ? (e.own !== undefined ? e.own : e.sup) : '');   // ຜູ້ປະເມີນລວມ (HR ເລືອກ ຫຼື ຫົວໜ້າໂດຍກົງ)
  const kpiOf = emp => A.B.kpi.find(k => k.emp === emp);
  const chip = (t, c) => `<span class="chip ${c || ''}">${esc(t)}</span>`;
  const kchip = st => chip(...(KPI_ST[st] || KPI_ST.none));
  const openRound = () => A.B.round && (A.B.round.status === 'setup' || A.B.round.status === 'eval');
  const f2Title = g => 'ປະເມີນ' + (g ? g.iiName : 'ພາວະຜູ້ນຳ');

  // ---------- plumbing ----------
  let toastT;
  function toast(msg, kind) {
    const t = $('#toast'); t.textContent = msg; t.className = 'show ' + (kind || '');
    clearTimeout(toastT); toastT = setTimeout(() => { t.className = ''; }, kind === 'err' ? 5000 : 2500);
  }
  async function send(req) {
    if (A.mode === 'demo') return handle(JSON.parse(JSON.stringify(req)), A.store);
    const res = await fetch(A.api, { method: 'POST', body: JSON.stringify(req), headers: { 'Content-Type': 'text/plain;charset=utf-8' } });
    return res.json();
  }
  // ໜ້າຜົນ/ຕິດຕາມ: ດຶງຂໍ້ມູນໃໝ່ງຽບໆ ເມື່ອເປີດໜ້າ ຫຼື ກັບມາແຖບນີ້ (ຄົນອື່ນ ຫຼື ແຖບອື່ນ ອາດແກ້ໄປແລ້ວ). ກຳລັງພິມຢູ່ ຫຼື ມີຄຳສັ່ງອື່ນແລ່ນ = ບໍ່ແຕະໜ້າຈໍ
  async function refresh() {
    if (!A.B || A.busy || A.quiet || document.hidden || !/^#(res|print|hr\/(results|map|progress))/.test(location.hash) || Date.now() - A.at < 10000) return;
    const at = A.at, t = LSG(tokKey()), hash = location.hash; let r;
    A.quiet = true;
    try { r = await send({ a: 'boot', t, round: A.roundSel }); } catch (e) { /* ເນັດຂັດຂ້ອງ: ໃຊ້ຂໍ້ມູນເກົ່າໄປກ່ອນ */ }
    A.quiet = false;
    const typing = [...document.querySelectorAll('#view input, #view textarea')].some(x => x === document.activeElement || (x.type !== 'checkbox' && x.value !== x.defaultValue));
    if (!r || !r.ok || A.busy || A.at !== at || LSG(tokKey()) !== t || location.hash !== hash || typing) return;
    A.at = Date.now();
    if (JSON.stringify(r.boot) !== JSON.stringify(A.B)) { A.B = r.boot; render(); }
  }
  async function call(a, extra, opt) {
    if (A.busy) return { ok: false, busy: true };          // ກັນກົດຊ້ຳ ຕອນເນັດຊ້າ
    A.busy = true; $('#busy').hidden = false;
    const req = Object.assign({ a, t: LSG(tokKey()), round: A.roundSel }, extra || {});
    let r;
    try {
      r = await send(req);
    } catch (e) { r = { ok: false, err: 'ເຊື່ອມຕໍ່ບໍ່ໄດ້ — ກວດອິນເຕີເນັດ ແລ້ວລອງໃໝ່' }; }
    A.busy = false; $('#busy').hidden = true;
    if (r.ok) { if (r.token) LSS(tokKey(), r.token); if (r.boot) { A.B = r.boot; A.at = Date.now(); } }
    else if (r.err === 'ກະລຸນາເຂົ້າລະບົບໃໝ່') { LSS(tokKey(), null); A.B = null; }
    if (!r.ok) toast(r.err, 'err');
    if (!(opt && opt.noRender)) render();
    return r;
  }
  function go(hash) { if (location.hash === hash) render(); else location.hash = hash; }

  // ---------- chrome ----------
  function sideHtml(B) {
    const m = B.me, r = B.round, org = String(B.config.orgName || '').trim();
    const roles = (m.roles || []).map(c => `<span class="gchip">${esc(roleName(c))}</span>`).join('');
    const res = B.results.find(x => x.emp === m.code && G(x.group));   // ຄະແນນຂອງຂ້ອຍ ຢູ່ກ້ອງໂລໂກ້ (ຈໍກວ້າງ)
    return `<div class="side-in${res ? ' has-score' : ''}"><div class="side-top">${r ? `<span class="gchip">${ic('cal')} ${esc(r.name)}</span>` : ''}</div>
      <div class="avatar xl" aria-hidden="true">${esc(initial(m.name))}</div>
      <div class="side-name">${esc(m.name)}</div><div class="side-pos">${esc(m.pos || '')}${m.dept ? ' · ' + esc(m.dept) : ''}</div>
      ${roles ? `<div class="side-roles">${roles}</div>` : ''}
      <button class="side-btn" data-act="logout">${ic('logout')} ອອກຈາກລະບົບ</button>
      ${r ? `<div class="side-lab">ຮອບປະເມີນ:</div><div class="side-box"><div class="sb-a"><small>ຮອບ</small><b>${esc(r.name)}</b></div><div class="sb-b"><small>ສະຖານະ</small><b>${ROUND_ST[r.status]}</b></div></div>` : ''}
      <img class="side-logo" src="${LOGO}" alt="LaoTai Group"><div class="side-org">${esc(org || 'ປະເມີນ KPI')}</div><div class="side-sub">ລະບົບປະເມີນຜົນການປະຕິບັດວຽກ (KPI)</div>${res ? `<div class="side-lab">ຄະແນນຂອງຂ້ອຍ${r && r.status === 'published' ? '' : ' (ຊົ່ວຄາວ)'}</div><a class="side-score" href="#res/${esc(m.code)}" aria-label="ເບິ່ງລາຍລະອຽດຄະແນນ">${radar(res)}</a>` : ''}</div>${CITY_SVG}`;
  }
  function chrome() {
    const B = A.B, top = $('#top'), nav = $('#nav'), bar = $('#demo-bar'), side = $('#side');
    top.hidden = nav.hidden = side.hidden = false;
    document.body.classList.add('app');
    const r = B.round;
    top.innerHTML = `<div class="bar-in"><a class="brand" href="#home"><span class="mark">${ic('target')}</span>ປະເມີນ KPI</a><span class="sp"></span>
      ${r ? `<span class="chip teal rchip">${ic('cal')} ${esc(r.name)} · ${ROUND_ST[r.status]}</span>` : ''}
      <a class="who" href="#pin" title="ປ່ຽນ PIN" style="color:inherit;text-decoration:none"><div class="nm"><b>${esc(B.me.name)}</b><span>${esc(B.me.pos || '')} · ປ່ຽນ PIN</span></div><div class="avatar" aria-hidden="true">${esc(initial(B.me.name))}</div></a>
      <button class="icon-btn lab" data-act="logout" title="ອອກຈາກລະບົບ">${ic('logout')}<span>ອອກ</span></button></div>`;
    const hs = location.hash.slice(1) || 'home', p1 = hs.split('/')[0], sub = p1 === 'res' && can('results') ? 'results' : p1 === 'hr' && hs.split('/')[1] || '', hcur = TAB_OF[sub] || sub;   // hcur = ແຖບ HR ທີ່ເປີດຢູ່ (ໃຫ້ເມນູຊ້າຍໄຮໄລ້)
    const cur = hcur === 'map' || hcur === 'results' ? 'hr/' + hcur : p1;
    const tabs = [['home', 'list', 'ວຽກຂອງຂ້ອຍ'], [can('results') ? 'hr/results' : 'res', 'chart', 'ຜົນປະເມີນ']].concat(can('peers') ? [['hr/map', 'users', 'ໃຜປະເມີນໃຜ']] : [], hrTabs().length ? [['hr', 'gear', 'ຈັດການ']] : []);
    const ht = hrTabs();
    document.body.classList.toggle('hr-rail', ht.length > 0);
    nav.innerHTML = `<a class="brand side-only" href="#home" aria-label="ປະເມີນ KPI" title="ປະເມີນ KPI"><span class="mark">${ic('target')}</span></a>` +
      tabs.map(([h, i, t]) => `<a href="#${h}" class="${ht.length && h.startsWith('hr') ? 'mob ' : ''}${cur === h || (h === 'home' && ['kpi', 'form', 'pick'].includes(cur)) ? 'on' : ''}" ${cur === h ? 'aria-current="page"' : ''}>${ic(i)}<span>${t}</span></a>`).join('') +
      hrGroups(ht).map(([g, L]) => `<div class="ng">${g}</div>` + L.map(([k, t]) => `<a class="dsk${hcur === k ? ' on' : ''}" href="#hr/${k}" ${hcur === k ? 'aria-current="page"' : ''}>${ic(TAB_IC[k])}<span>${t}</span></a>`).join('')).join('');
    side.innerHTML = sideHtml(B);
    bar.hidden = A.mode !== 'demo';
    if (A.mode === 'demo') {
      const opts = A.store.load().staff.map(s => `<option value="${esc(s.code)}" ${s.code === B.me.code ? 'selected' : ''}>${esc(s.name)} — ${esc(s.pos)}</option>`).join('');
      bar.innerHTML = `<div class="wrap"><b>ໂໝດທົດລອງ</b><span>ເປັນ:</span><select id="demo-who" aria-label="ສະຫຼັບຜູ້ໃຊ້">${opts}</select>
        <button class="link" data-act="demoReset">ລ້າງຂໍ້ມູນທົດລອງ</button></div>`;
    }
  }
  function hideChrome() { $('#top').hidden = $('#nav').hidden = $('#side').hidden = $('#demo-bar').hidden = true; document.body.classList.remove('app'); }

  // ---------- setup / login ----------
  function vSetup() {
    hideChrome();
    return `<div class="auth"><div class="auth-brand"><span class="mark">${ic('target')}</span><div><b>ປະເມີນ KPI</b><div class="muted small">ກຸ່ມບໍລິສັດ ລາວໃຕ້</div></div></div><h1>ເຊື່ອມຕໍ່ລະບົບ</h1>
    <div class="card"><h2>ເຊື່ອມຕໍ່ລະບົບຂອງບໍລິສັດ</h2><p class="muted">ວາງລິ້ງ Apps Script ທີ່ HR ສົ່ງໃຫ້</p>
      <label class="f"><span>ລິ້ງ</span><input id="api-url" class="in" inputmode="url" placeholder="https://script.google.com/macros/s/…/exec"></label>
      <button class="btn pri block" data-act="setApi">ເຊື່ອມຕໍ່</button></div></div>`;
  }
  function vLogin() {
    hideChrome();
    let demo = '';
    if (A.mode === 'demo') {
      demo = `<div class="card"><h3>ໂໝດທົດລອງ — ກົດເລືອກຄົນເພື່ອເຂົ້າ (PIN 1234)</h3>` +
        A.store.load().staff.map(s => `<div class="list-row" data-act="demoLogin" data-code="${esc(s.code)}"><div class="grow"><b>${esc(s.name)}</b>
          <div class="muted">${esc(s.pos)} · ${esc(s.dept)}${(s.roles || []).map(r => ' · ' + (ROLE_T[r] || r)).join('')}</div></div><span class="chip">${esc(s.code)}</span></div>`).join('') + `</div>`;
    }
    return `<div class="auth"><div class="auth-brand"><span class="mark">${ic('target')}</span><div><b>ປະເມີນ KPI</b><div class="muted small">ກຸ່ມບໍລິສັດ ລາວໃຕ້</div></div></div><h1>ເຂົ້າລະບົບ</h1>
    <form class="card" data-submit="login">
      <label class="f"><span>ລະຫັດພະນັກງານ</span><input id="lg-code" class="in" autocomplete="username" autocapitalize="characters" required></label>
      <label class="f" id="lg-pin-box" hidden><span>PIN (ບັນຊີນີ້ຕ້ອງໃສ່ PIN)</span><input id="lg-pin" class="in" type="password" inputmode="numeric" autocomplete="current-password" maxlength="6"></label>
      <button class="btn pri block">ເຂົ້າລະບົບ ${ic('go')}</button>
      <p class="muted" style="margin-top:8px">ໃສ່ລະຫັດພະນັກງານ ແລ້ວກົດເຂົ້າລະບົບ. ເຂົ້າຄັ້ງທຳອິດ ລະບົບຈະໃຫ້ຕັ້ງ PIN ເອງ. ລືມ PIN? ຕິດຕໍ່ HR</p></form>
    ${demo}${DEFAULT_API ? '' : '<button class="link" data-act="resetMode">ປ່ຽນການເຊື່ອມຕໍ່</button>'}</div>`;
  }

  // ---------- ຕັ້ງ / ປ່ຽນ PIN ຂອງຕົນເອງ ----------
  function vPin() {
    const first = !A.B.me.hasPin, f = (id, t, ac) => `<label class="f"><span>${t}</span><input id="${id}" class="in" type="password" inputmode="numeric" pattern="[0-9]{4,6}" maxlength="6" autocomplete="${ac}" required></label>`;
    return `${first ? '' : `<a class="back" href="#home">${ic('back')} ກັບຄືນ</a>`}<h2>${first ? 'ຕັ້ງ PIN ຂອງທ່ານ' : 'ປ່ຽນ PIN'}</h2>
      <form class="card" data-submit="myPin">${first ? '<p class="muted">ເຂົ້າລະບົບຄັ້ງທຳອິດ: ຕັ້ງ PIN 4–6 ຕົວເລກ. ເທື່ອຕໍ່ໄປ ເຂົ້າລະບົບດ້ວຍ ລະຫັດພະນັກງານ + PIN ນີ້. ຢ່າບອກ PIN ໃຫ້ຄົນອື່ນ.</p>' : f('pin-old', 'PIN ເກົ່າ', 'current-password')}
      ${f('pin-new', 'PIN ໃໝ່ (4–6 ຕົວເລກ)', 'new-password')}${f('pin-new2', 'ໃສ່ PIN ໃໝ່ອີກເທື່ອ', 'new-password')}
      <button class="btn pri block">${ic('check')} ບັນທຶກ PIN</button></form>`;
  }

  // ---------- home ----------
  // ຖ້າຜູ້ປະເມີນມີຫຼາຍຟອມກ່ຽວກັບຄົນດຽວກັນ ໃຫ້ເຫັນຊື່ຟອມ
  function dutyInfo(d) {
    const e = S(d.emp) || { name: d.emp, pos: '' }, g = G(e.group), who = `${esc(e.name)}${e.pos ? ' · ' + esc(e.pos) : ''}`;
    switch (d.kind) {
      case 'f1': return { t: 'ປະເມີນລວມ', sub: who, href: '#form/1/' + d.emp, blocked: d.blocked };
      case 'f2': return { t: f2Title(g), sub: who, href: '#form/2/' + d.emp + '/' + d.fid };
      case 'f3': return { t: 'ປະເມີນເພື່ອນຮ່ວມງານ', sub: who, href: '#form/3/' + d.emp + '/' + d.fid };
      case 'f4': return { t: 'ປະເມີນຫົວໜ້າຂອງທ່ານ', sub: who, href: '#form/4/' + d.emp + '/' + d.fid };
      case 'f5': return { t: 'ປະເມີນປະຈຳປີ', sub: who, href: '#form/5/' + d.emp + '/' + d.fid };
    }
    return { b: '?', t: d.kind, sub: who, href: '#home' };
  }
  const KIND_IC = { f1: 'target', f2: 'pulse', f3: 'users', f4: 'users', f5: 'file' };
  function dutyRow(d) {
    const x = dutyInfo(d), icn = ic(KIND_IC[d.kind] || 'list');
    if (d.soon) return `<div class="srow"><span class="sico">${icn}</span><div class="grow"><div class="t">${x.t}</div><div class="muted small">${x.sub}</div>
      <div class="muted small">ລໍຖ້າ HR ເປີດຮອບປະເມີນ ຈຶ່ງກອກໄດ້</div></div>${chip('ຍັງບໍ່ເປີດ', 'grey')}</div>`;
    if (x.blocked) return `<div class="srow"><span class="sico">${icn}</span><div class="grow"><div class="t">${x.t}</div><div class="muted small">${x.sub}</div>
      <div class="muted small">HR ຍັງບໍ່ໄດ້ອັບໂຫລດ KPI ຂອງຄົນນີ້</div></div>${chip('ຍັງເຮັດບໍ່ໄດ້', 'grey')}</div>`;
    return `<a class="srow${d.done ? ' done' : ''}" href="${x.href}"><span class="sico">${d.done ? ic('check') : icn}</span><div class="grow"><div class="t">${x.t}</div>
      <div class="muted small">${x.sub}</div></div>${d.done ? chip('ເຮັດແລ້ວ', 'ok') : (x.chip || `<span class="pill-btn">ເຮັດເລີຍ ${ic('go')}</span>`)}</a>`;
  }
  // ໜ້າຫຼັກ: 1) ຂ້ອຍຕ້ອງປະເມີນໃຜ (ແຕ່ລະຄົນ + ຟອມ) 2) ວຽກ KPI (ຖ້າມີ) 3) ຄະແນນຂອງຂ້ອຍ
  const FORM_K = ['f1', 'f2', 'f3', 'f4', 'f5'];
  // ໄຟລ໌ KPI ຂອງແຕ່ລະຄົນ ຕາມ KPI_TO_Audit: KPI_<ຊື່>_2026 (ປີ ເອົາຈາກຊື່ໄຟລ໌ຂອງກຸ່ມ)
  // ຊື່ໄຟລ໌ທີ່ HR ອັບໂຫລດແທ້ ກ່ອນ; ບໍ່ມີ → ປະກອບຈາກຊື່ພະນັກງານ
  const kpiFile = e => { const g = G(e.group), h = ((kpiOf(e.code) || {}).hist || []).filter(x => x.act === 'HR ອັບໂຫລດ' && x.msg).pop(); return h ? h.msg : g && g.file ? 'KPI_' + e.name + (g.file.match(/_\d{4}$/) || [''])[0] : ''; };
  const dutyForm = d => {
    if (d.kind === 'f1') { const e = S(d.emp); return (e && !d.blocked && kpiFile(e)) || 'ປະເມີນລວມ (ຟອມ KPI ຫຼັກ)'; }   // ຊື່ໄຟລ໌ ສະແດງເມື່ອອັບໂຫລດແລ້ວເທົ່ານັ້ນ
    const f = A.B.config.forms.find(x => x.id === d.fid);
    return f ? f.name : dutyInfo(d).t;
  };
  function formBtn(d) {
    const x = dutyInfo(d), t = `<span class="grow">${esc(dutyForm(d))}</span>`;
    if (d.soon) return `<div class="fbtn off">${t}${chip('ຍັງບໍ່ເປີດ', 'grey')}</div>`;
    // ຍັງບໍ່ມີໄຟລ໌ KPI ລາຍຄົນ: ບອກວ່າລໍຫຍັງ; HR ກົດໄປອັບໂຫລດໄດ້ເລີຍ
    if (x.blocked) return can('kpiReview') || can('peers') ? `<a class="fbtn off" href="#hr/work/kpi">${t}${chip('ຍັງບໍ່ມີ KPI · ກົດອັບໂຫລດ', 'warn')}</a>`
      : `<div class="fbtn off">${t}${chip('ລໍ HR ອັບໂຫລດໄຟລ໌ KPI', 'grey')}</div>`;
    const mine = d.done && A.B.answersMine.find(a => a.form === Number(d.kind[1]) && a.emp === d.emp && (d.kind === 'f1' || (a.ans && a.ans.f === d.fid)));   // ຄະແນນລວມຂອງຟອມທີ່ສົ່ງແລ້ວ
    return `<a class="fbtn${d.done ? ' done' : ''}" href="${x.href}">${t}${d.done ? chip('✓ ສົ່ງແລ້ວ' + (mine && mine.sc != null ? ' · ' + scT(mine.form, mine.sc) : ''), 'ok') : `<span class="pill-btn">ກອກ ${ic('go')}</span>`}</a>`;
  }
  // ໜ້າຫຼັກສະແດງແຕ່ຊື່; ກົດເຂົ້າໄປ (#p/ລະຫັດ) ຈຶ່ງເຫັນວຽກທີ່ຕ້ອງເຮັດ
  const PERSON_K = FORM_K;
  const personDuties = emp => A.B.duties.filter(d => d.emp === emp && PERSON_K.includes(d.kind)).sort((x, y) => x.kind.localeCompare(y.kind));
  const personHead = (e, right) => `<div class="pc-h"><span class="avatar" aria-hidden="true">${esc(initial(e.name))}</span>
      <div class="grow"><b>${esc(e.name)}</b><div class="muted small">${esc([e.pos, e.dept].filter(Boolean).join(' · '))}</div></div>${right}</div>`;
  function personCard(emp) {
    const e = S(emp) || { name: emp }, L = personDuties(emp), n = L.filter(d => d.done).length;
    return `<a class="pcard pc-link${n === L.length ? ' all' : ''}" href="#p/${esc(emp)}">${personHead(e, chip(n + '/' + L.length, n === L.length ? 'ok' : 'grey') + ic('go'))}</a>`;
  }
  const backTo = emp => (personDuties(emp).length ? '#p/' + emp : '#home');
  function vPerson(emp) {
    const e = S(emp), L = e ? personDuties(emp) : [];
    if (!L.length) return notFound();
    const soon = L.some(d => d.soon);
    return `<a class="back" href="#home">${ic('back')} ກັບຄືນ</a><div class="pcard pc-page">${personHead(e, '')}
      ${soon ? `<div class="alert info">ຮອບປະເມີນຍັງບໍ່ເປີດ — ຟອມຈະກົດກອກໄດ້ ເມື່ອ HR ເປີດຮອບປະເມີນ.</div>` : ''}
      ${L.map(formBtn).join('')}</div>`;
  }
  function myScore() {
    const B = A.B, me = B.me, r = B.results.find(x => x.emp === me.code), own = kpiOf(me.code);
    if (!r && !G(me.group)) return '';
    let h = `<div class="card"><div class="card-h">${ic('chart')}<h3>ຄະແນນຂອງຂ້ອຍ</h3></div>`;
    if (r && G(r.group)) {
      h += `${B.round && B.round.status === 'published' ? '' : '<p class="muted small">ຄະແນນຊົ່ວຄາວ · ຜົນສຸດທ້າຍ ເມື່ອ HR ປະກາດ</p>'}<div class="my-radar">${radar(r)}</div>
        <a class="pill-btn" href="#res/${esc(me.code)}">ເບິ່ງລາຍລະອຽດ ${ic('go')}</a>`;
    } else h += `<p class="muted">ຄະແນນຂອງທ່ານຈະສະແດງຢູ່ນີ້ ເມື່ອມີຄົນປະເມີນທ່ານ.</p>`;
    if (own || G(me.group)) h += `<p class="muted small" style="margin-top:10px">KPI ຂອງຂ້ອຍ: ${own ? kchip(own.status) + ` <a href="#kpi/${esc(me.code)}">ເບິ່ງ</a>` : 'ຍັງບໍ່ມີ'}</p>`;
    return h + '</div>';
  }
  function vHome() {
    const B = A.B, r = B.round;
    if (!r) return `<div class="card"><h2>ຍັງບໍ່ມີຮອບປະເມີນ</h2><p>${can('round') ? '<a href="#hr/round">ສ້າງຮອບປະເມີນ</a>' : 'ລໍຖ້າ HR ເປີດຮອບປະເມີນ'}</p></div>`;
    const ev = B.duties.filter(d => FORM_K.includes(d.kind)).sort((x, y) => x.kind.localeCompare(y.kind));
    const fin = emp => personDuties(emp).every(d => d.done);
    const people = [...new Set(B.duties.filter(d => PERSON_K.includes(d.kind)).map(d => d.emp))]
      .sort((x, y) => (fin(x) - fin(y)) || nm(x).localeCompare(nm(y)));
    const nDone = ev.filter(d => d.done).length, pct = ev.length ? Math.round(nDone / ev.length * 100) : 0;
    let h = `<h1>ສະບາຍດີ ${esc(B.me.name)}</h1><p class="muted">${esc(r.name)} · ${ROUND_ST[r.status]}</p>`;
    if (r.id !== (B.rounds.find(x => x.status === 'setup' || x.status === 'eval') || {}).id && A.roundSel)
      h += `<div class="alert info">ກຳລັງເບິ່ງຮອບເກົ່າ <button class="link" data-act="roundSel" data-id="">ກັບໄປຮອບປັດຈຸບັນ</button></div>`;
    // ສະຫຼຸບ
    const sub = !ev.length ? 'ຮອບນີ້ ທ່ານບໍ່ມີຄົນທີ່ຕ້ອງປະເມີນ' : r.status === 'setup' ? 'ລໍຖ້າ HR ເປີດຮອບປະເມີນ ຈຶ່ງກອກໄດ້' : `ສົ່ງແລ້ວ ${nDone} / ${ev.length} ຟອມ`;
    const all = ev.length && nDone === ev.length;
    if (ev.length || openRound()) h += `<div class="hero${all || !ev.length ? ' done' : ''}"><div class="hero-ic">${ic(all ? 'check' : 'users')}</div><div class="grow">
      <div class="hero-t">${all ? 'ປະເມີນຄົບແລ້ວ ຂອບໃຈ!' : ev.length ? `ທ່ານຕ້ອງປະເມີນ ${people.length} ຄົນ` : 'ບໍ່ມີຄົນຕ້ອງປະເມີນ'}</div><div class="hero-s">${sub}</div>
      ${ev.length ? `<div class="hbar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div>` : ''}</div></div>`;
    h += gotCard() + pickCard();
    // ຄົນທີ່ຂ້ອຍຕ້ອງປະເມີນ
    if (people.length) h += `<h2 class="sec-t">ຄົນທີ່ຂ້ອຍຕ້ອງປະເມີນ</h2><div class="pc-grid">${people.map(personCard).join('')}</div>`;
    return h + myScore();
  }

  // ---------- ເລືອກຄົນທີ່ຈະປະເມີນເອງ (ຟອມດຽວ; ຄົນໜຶ່ງຖືກປະເມີນໄດ້ບໍ່ເກີນ P.max ຄົນ; ຜູ້ຖືກປະເມີນບໍ່ເຫັນວ່າໃຜເລືອກ) ----------
  const pickForm = () => { const P = A.B.pick; return P && openRound() ? A.B.config.forms.find(f => f.id === P.fid) : null; };
  function gotCard() {
    const g = (A.B.pick || {}).got;
    if (!g || !pickForm()) return '';
    const left = Math.max(0, g.min - g.n);
    return `<div class="card"><div class="card-h">${ic('users')}<h3>ເພື່ອນຮ່ວມງານປະເມີນທ່ານ</h3>${chip(g.n + '/' + (A.B.pick.max || 5) + ' ຄົນ', g.n >= g.min ? 'ok' : 'warn')}</div>
      <p class="muted small">${left ? `ຍັງຂາດອີກ ${left} ຄົນ (ຂັ້ນຕ່ຳ ${g.min} ຄົນ ຈຶ່ງຈະນັບຄະແນນ)` : `ຄົບຂັ້ນຕ່ຳ ${g.min} ຄົນແລ້ວ`} · ບໍ່ເຫັນວ່າໃຜເປັນຄົນປະເມີນ</p></div>`;
  }
  function pickCard() {
    const P = A.B.pick, F = pickForm();
    if (!F) return '';
    return `<a class="card go" href="#pick"><div class="card-h">${ic('users')}<h3>ເລືອກຄົນທີ່ຈະປະເມີນ</h3>${chip(P.mine.length + ' ຄົນ', P.mine.length ? 'teal' : 'grey')}</div>
      <p class="muted small">${esc(F.name)}</p></a>`;
  }
  function vPick() {
    const P = A.B.pick, F = pickForm();
    if (!F) return notFound();
    const L = A.pick || (A.pick = P.mine.slice()), q = (A.pq || '').trim().toLowerCase();
    const sent = new Set(A.B.duties.filter(d => d.kind === 'f3' && d.fid === P.fid && d.done).map(d => d.emp));
    const has = new Set(A.B.duties.filter(d => d.kind === 'f3').map(d => d.emp).concat(P.mine));   // ຂ້ອຍນັບຢູ່ໃນ P.n ແລ້ວ
    const people = A.B.staff.filter(s => s.code !== me().code && s.active !== false && G(s.group) && (!q || (s.name + ' ' + (s.dept || '') + ' ' + (s.pos || '')).toLowerCase().includes(q)))
      .sort((x, y) => x.name.localeCompare(y.name));   // ບໍ່ຍ້າຍແຖວຕອນຕິກ: ຄົນທີ່ເລືອກ ຂຶ້ນຢູ່ແຖບດ້ານເທິງແລ້ວ
    return `<a class="back" href="#home">${ic('back')} ກັບຄືນ</a><h1>ເລືອກຄົນທີ່ຈະປະເມີນ</h1>
      <p class="muted">${esc(F.name)}<br>ຄົນໜຶ່ງ ມີເພື່ອນປະເມີນໄດ້ ${P.max} ຄົນ — ຄົນທີ່ຄົບແລ້ວ ເລືອກອີກບໍ່ໄດ້ · ຄົນທີ່ຖືກປະເມີນ ບໍ່ເຫັນວ່າໃຜປະເມີນ</p>
      <div class="card">${selBar(L, 'pick')}<input class="in" id="pq" placeholder="ຄົ້ນຫາຊື່ / ພະແນກ" value="${esc(A.pq || '')}" style="margin-bottom:8px">
      <div class="asglist">${people.map(s => {
        const on = L.includes(s.code), lock = sent.has(s.code), n = (P.n || {})[s.code] || 0, full = !on && !has.has(s.code) && n >= P.max;
        return `<label class="check" style="border-bottom:1px solid var(--line);flex-wrap:nowrap"><input type="checkbox" class="pk" value="${esc(s.code)}" ${on ? 'checked' : ''} ${lock || full ? 'disabled' : ''}>
          <span class="grow" style="min-width:0">${esc(s.name)} <span class="muted small">${esc([s.pos, s.dept].filter(Boolean).join(' · '))}</span></span>${lock ? chip('ສົ່ງແລ້ວ', 'ok') : chip((full ? 'ຄົບ ' : '') + n + '/' + P.max, full ? 'warn' : 'grey')}</label>`;
      }).join('') || '<p class="muted">ບໍ່ພົບ</p>'}</div></div>
      <div class="fbar no-print"><div class="fb-prog"><div class="t">ເລືອກແລ້ວ ${L.length} ຄົນ</div></div><button class="btn pri" data-act="pickSave">${ic('check')} ບັນທຶກ</button></div>`;
  }

  // ---------- KPI ----------
  function kpiTable(items, f1i) {
    return `<div class="scroll"><table class="tbl"><thead><tr><th>ຕົວຊີ້ວັດ</th><th>ເປົ້າໝາຍ</th><th class="n">ນ້ຳໜັກ</th>${f1i ? '<th class="n">ບັນລຸ</th>' : ''}</tr></thead><tbody>
      ${items.map((it, i) => `<tr><td>${esc(it.t)}</td><td>${esc(it.target)}</td><td class="n">${it.w}%</td>${f1i ? `<td class="n">${f1i[i]}%</td>` : ''}</tr>`).join('')}
      <tr><td colspan="2"><b>ລວມ</b></td><td class="n"><b>${items.reduce((s, it) => s + Number(it.w), 0)}%</b></td>${f1i ? '<td></td>' : ''}</tr></tbody></table></div>`;
  }
  function vKpi(emp) {
    const e = S(emp);
    if (!e) return notFound();
    const k = kpiOf(emp), g = effG(A.B.config, e.group, k);   // ນ້ຳໜັກຕາມໄຟລ໌ຂອງຄົນນັ້ນ ຄືກັບຕອນຄິດຄະແນນ
    let h = `<a class="back" href="${backTo(emp)}">${ic('back')} ກັບຄືນ</a><h1>KPI ດ້ານ I — ${esc(e.name)}</h1>
      <p class="muted">${esc(e.pos)} · ${esc(e.dept)} · ກຸ່ມ ${esc(g ? g.name : '-')} · ນ້ຳໜັກດ້ານ I = ${g ? g.w[0] : '?'}%</p>`;
    h += k && k.status === 'ok' ? `<div class="card">${kpiTable(k.items)}</div>` : `<div class="card"><p>ຍັງບໍ່ມີ KPI — HR ຕ້ອງອັບໂຫລດໄຟລ໌ KPI ຂອງຄົນນີ້.</p></div>`;
    if (k && (k.hist || []).length) h += `<details><summary>ປະຫວັດ (${k.hist.length})</summary><div class="card">${k.hist.slice().reverse().map(x =>
      `<div class="small"><b>${esc(nm(x.by))}</b> — ${esc(x.act)}${x.msg ? ': ' + esc(x.msg) : ''} <span class="muted">${fdate(x.at)}</span></div>`).join('')}</div></details>`;
    return h;
  }

  // ---------- forms ----------
  const FKIND = { 2: 'sup', 3: 'peer', 4: 'team', 5: 'year' };
  const formFor = (g, n) => A.B.config.forms.find(f => f.id === (g.fs || {})[FKIND[n]]);
  function formSpec(n, e, fid) {
    const k = kpiOf(e.code), g = effG(A.B.config, e.group, k);
    if (n === 1) {
      const items = k ? k.items : [];
      // ລຽງ I, II, III, IV ຕາມ Excel (II = ສ່ວນຄວາມເສຍສະຫຼະ ທີ່ຜູ້ປະເມີນລວມໃຫ້; ນ້ຳໜັກສະແດງເປັນ % ຂອງທັງໝົດ ຄືໃນ Excel)
      return { title: 'ປະເມີນລວມ', items, texts: ['str', 'imp', 'cmt'], groups: [['i', items]]
        .concat((g.iiRows || []).some(r => r.k === 'sup') ? [['sup', [Object.assign({ t: 'ການປະເມີນຈາກຫົວໜ້າສາຍງານ', tg: '' }, g.iiRows.find(r => r.k === 'sup'))]]] : [])
        .concat(g.split.sac ? [['sac', [Object.assign({ t: 'ຄວາມເສຍສະຫຼະຕໍ່ອົງກອນ', tg: '', w: Math.round(g.w[1] * g.split.sac) / 100 }, (g.iiRows || []).find(r => r.k === 'sac'))]]] : [])
        .concat([['iii', g.iii]], g.w[3] ? [['iv', g.iv]] : []) };
    }
    const F = A.B.config.forms.find(f => f.id === fid) || formFor(g, n);
    return { title: n === 2 ? f2Title(g) : n === 3 ? 'ປະເມີນເພື່ອນຮ່ວມງານ' : n === 5 ? 'ປະເມີນປະຈຳປີ' : 'ປະເມີນຫົວໜ້າ', F, texts: ['note'], groups: [['v', F ? F.items : []]] };
  }
  const TEXT_T = { str: 'ຈຸດແຂງ', imp: 'ຈຸດທີ່ຄວນປັບປຸງ', cmt: 'ຄຳເຫັນໂດຍລວມ', note: 'ຄຳເຫັນເພີ່ມເຕີມ (ບໍ່ບັງຄັບ)' };
  const cmLine = (cm, key) => (cm && cm[key] ? `<div class="cmline small"><b>ຄຳເຫັນ:</b> ${esc(cm[key])}</div>` : '');
  const oldDraft = (n, emp, fid) => `kpi_draft_${A.B.round ? A.B.round.id : ''}_${n}_${emp}${fid ? '_' + fid : ''}`;   // ກະແຈເກົ່າ (ບໍ່ແຍກຄົນ): ອ່ານຄັ້ງດຽວແລ້ວລຶບ
  const draftKey = (n, emp, fid) => oldDraft(n, emp, fid) + '_by_' + me().code;   // ແຍກຕາມຜູ້ກອກ: ຄອມໃຊ້ຮ່ວມກັນ ບໍ່ເຫັນຮ່າງຂອງຄົນອື່ນ
  function vForm(nS, emp, fidArg) {
    const n = Number(nS), e = S(emp);
    if (!e || !G(e.group) || ![1, 2, 3, 4, 5].includes(n)) return notFound();
    const fid = n === 1 ? '' : (fidArg || ((A.B.duties.find(d => d.kind === 'f' + n && d.emp === emp) || {}).fid) || '');
    const g = effG(A.B.config, e.group, kpiOf(e.code)), sp = formSpec(n, e, fid);
    const prev = A.B.answersMine.find(a => a.form === n && a.emp === emp && (n === 1 || (a.ans && a.ans.f === fid)));
    const done = prev && prev.status === 'sub';
    if (!prev && !A.B.duties.some(d => d.kind === 'f' + n && d.emp === emp && (n === 1 || d.fid === fid))) return notFound();   // ບໍ່ໄດ້ຖືກມອບໝາຍ
    let st = prev ? prev.ans : null;
    // ຮ່າງໃຊ້ໄດ້ ຖ້າເລີ່ມຈາກຄຳຕອບສະບັບດຽວກັນ (at) — ຟອມທີ່ HR ເປີດຄືນ ບໍ່ໃຫ້ຮ່າງເກົ່າ/ຮ່າງຫວ່າງ ບັງຄຳຕອບທີ່ສົ່ງແລ້ວ
    if (!done) {
      const ok0 = oldDraft(n, emp, fid);
      try { const d = JSON.parse(LSG(draftKey(n, emp, fid)) || LSG(ok0) || 'null'); if (d && (d.at || 0) === (prev ? prev.at : 0)) st = d; } catch (x) { /* ignore */ }
      LSS(ok0, null);
    }
    st = st || {};
    const sv = name => (['sac', 'sup'].includes(name) && st[name] != null && !Array.isArray(st[name]) ? [st[name]] : st[name]);
    const noKpi = n === 1 && !sp.items.length, noForm = noKpi || (n > 1 && !sp.F);   // ບໍ່ມີ KPI ດ້ານ I = ບໍ່ເປີດຟອມ (ບໍ່ໃຫ້ກອກຟອມທີ່ຂາດດ້ານ I)
    const kind = { 1: 'ປະເມີນລວມ', 2: f2Title(g), 3: 'ປະເມີນເພື່ອນຮ່ວມງານ', 4: 'ປະເມີນຫົວໜ້າ', 5: 'ປະເມີນປະຈຳປີ' }[n];
    let h = `<a class="back" href="${backTo(e.code)}">${ic('back')} ກັບຄືນ</a><div class="card fhead"><div class="fh-top"><div class="avatar lg" aria-hidden="true">${esc(initial(e.name))}</div>
      <div class="grow"><div class="fh-kind"><span class="chip fkind">${esc(kind)}</span></div>
      <h1>${esc(e.name)}</h1><div class="muted">${esc(e.pos)} · ${esc(e.dept)} · ກຸ່ມ ${esc(g.name)}</div></div>${done ? chip('ສົ່ງແລ້ວ ' + fdate(prev.at), 'ok') + (prev.sc != null ? chip('ຄະແນນລວມຟອມນີ້ ' + scT(n, prev.sc), 'teal') : '') : ''}</div>`;
    if (done) h += `<div class="alert ok" style="margin:14px 0 0">ທ່ານສົ່ງຟອມນີ້ແລ້ວ — ແກ້ບໍ່ໄດ້. ຖ້າຕ້ອງແກ້ ໃຫ້ HR ເປີດຄືນໃຫ້.</div>`;
    else {
      if (n === 5) h += `<div class="fnote" style="margin-top:12px">${ic('target')} <div>ກົດໃຫ້ຄະແນນ <b>1–5</b> ທຸກຂໍ້:${YEAR_LV.map(l => `<div class="small"><b>${l[1]} ${l[2]}</b> — ${l[3]}</div>`).join('')}<div class="small" style="margin-top:4px">ໃຫ້ຄະແນນ <b>1, 2 ຫຼື 5</b> ຕ້ອງໃສ່ຄຳເຫັນ.</div></div></div>`;
      else h += `<div class="fnote" style="margin-top:12px">${ic('target')} <span>ໃສ່ <b>% ທີ່ໄດ້</b> (0–100) ຂອງແຕ່ລະຂໍ້. ກົດຕົວເລກດ້ານລຸ່ມເພື່ອເລືອກໄວ. ເປົ້າໝາຍຂອງແຕ່ລະຂໍ້ສະແດງໃຫ້ເຫັນ. ຂໍ້ທີ່ໃຫ້ <b>ຕ່ຳກວ່າ 75%</b> ຫຼື <b>95–100%</b> ຕ້ອງໃສ່ຄຳເຫັນ.</span></div>`;
      if (n === 3 || n === 4) h += `<div class="fnote">${ic('shield')} <span>ຊື່ຂອງທ່ານ ຈະບໍ່ສະແດງໃຫ້ຜູ້ຖືກປະເມີນ ຫຼື ຫົວໜ້າເຫັນ</span></div>`;
      if (n === 1) h += `<div class="ftiles-h muted small">ຄະແນນທີ່ທ່ານໃຫ້ຕອນນີ້ · ດ້ານ II ມາຈາກຄະແນນທີ່ຄົນອື່ນໃຫ້</div><div id="live" class="ftiles"></div>`;
      else h += `<div class="ftiles-h muted small">${n === 5 ? 'ຜົນຂອງຟອມນີ້ (ບໍ່ນັບເຂົ້າຄະແນນ KPI)' : 'ຄະແນນລວມຂອງຟອມນີ້ (ສະເລ່ຍຖ່ວງນ້ຳໜັກ)'}</div><div id="live" class="ftiles"></div>`;
    }
    if (noForm) h += `<div class="alert" style="margin-top:12px">${noKpi ? 'ຄົນນີ້ຍັງບໍ່ມີ KPI (ດ້ານ I). ໃຫ້ HR ອັບໂຫລດໄຟລ໌ KPI ຂອງຄົນນີ້ກ່ອນ ແລ້ວຈຶ່ງກອກຟອມໄດ້.' : 'ກຸ່ມນີ້ຍັງບໍ່ໄດ້ເລືອກຟອມ. ໃຫ້ HR ເລືອກໃນ ໜ້າ HR › ຟອມ ກ່ອນ.'}</div>`;
    h += `</div><div id="fm" data-n="${n}" data-emp="${esc(emp)}" data-fid="${esc(fid)}" data-at="${prev ? prev.at : 0}">`;
    const sec = (key, num, title, sub, weight, rows) => `<section class="card fsec" data-sec="${key}"><div class="fsec-h"><span class="snum">${num}</span>
      <div class="grow"><h2>${title}</h2>${sub ? `<div class="muted small">${sub}</div>` : ''}</div>${weight ? chip(weight) : ''}${done ? '' : '<span class="sprog">0/0</span>'}</div><div class="qlist">${rows}</div></section>`;
    // ຄຳເຫັນຕໍ່ຂໍ້: ຢູ່ຖັດຈາກຊ່ອງຄະແນນ; ສົ່ງແລ້ວ = ສະແດງເປັນຂໍ້ຄວາມ
    const cmBox = (key, t) => { const v = (st.cm || {})[key]; return done ? (v ? `<div class="qcm">${cmLine(st.cm, key)}</div>` : '') : `<textarea class="in qcm" data-cm="${key}" rows="1" maxlength="500" placeholder="ຄຳເຫັນ (ບໍ່ບັງຄັບ)" aria-label="ຄຳເຫັນ: ${esc(t)}">${esc(v)}</textarea>`; };
    const prow = (name, i, it, val) => {
      const tg = it.tg != null && it.tg !== '' ? it.tg : it.target;
      return `<div class="qrow krow" data-pitem="${name}.${i}"><div class="qt"><span class="qn">${it.n != null ? it.n : i + 1}</span><div class="qtx"><b>${esc(it.t)}</b> ${chip(it.w + '%')}
        ${tg || it.u ? `<div class="muted small">${it.u ? 'ຫົວໜ່ວຍ: ' + esc(it.u) + (tg ? ' · ' : '') : ''}${tg ? 'ເປົ້າໝາຍ: ' + esc(tg) : ''}</div>` : ''}</div></div>
        <div class="kin"><div class="pin"><input class="in" type="number" inputmode="decimal" min="0" max="100" data-p="${name}.${i}" aria-label="% ທີ່ໄດ້ ${esc(it.t)}"
          value="${val != null ? val : ''}" ${done ? 'disabled' : ''}><span>%</span></div>
        ${done ? '' : `<div class="qlabel">ກົດເລືອກໄວ:</div><div class="quick">${[100, 90, 80, 70, 60, 50].map(v => `<button type="button" data-act="setPct" data-k="${name}.${i}" data-v="${v}" aria-label="ຕັ້ງ ${v}%">${v}</button>`).join('')}</div>`}</div>${cmBox(name + '.' + i, it.t)}</div>`;
    };
    const HINT = 'ໃສ່ % ທີ່ໄດ້ (0–100) ແຕ່ລະຂໍ້';
    const SEC = {
      i: ['I', 'ຄວາມສາມາດ ແລະ ຂອບເຂດວຽກງານ', 'ໃສ່ % ທີ່ບັນລຸເປົ້າໝາຍ (0–100) ຂອງແຕ່ລະຕົວຊີ້ວັດ', g.w[0] + '%'],
      iii: ['III', 'ລະບຽບວິໄນ', HINT, g.w[2] + '%'], iv: ['IV', 'ເສດຖະກິດ ການເມືອງ-ສັງຄົມ', HINT, g.w[3] + '%'],
      sac: ['II', esc(g.iiName), (g.iiRows || []).some(r => r.k === 'sup') ? 'ທ່ານກອກຂໍ້ຫົວໜ້າສາຍງານ ແລະ ຄວາມເສຍສະຫຼະ — ຂໍ້ເພື່ອນຮ່ວມງານ HR ເປັນຜູ້ກອກ' : 'ທ່ານປະເມີນສະເພາະຂໍ້ຄວາມເສຍສະຫຼະ — ສ່ວນອື່ນຂອງດ້ານ II ມາຈາກຄົນອື່ນ', g.w[1] + '%'],
      v: [n === 2 ? 'II' : ic(n === 3 ? 'users' : 'pulse'), sp.F ? esc(sp.F.name) : '', HINT, '']
    };
    // ດ້ານ II: ສະແດງທຸກແຖວຕາມ Excel; ແຖວທີ່ຄົນອື່ນເປັນຜູ້ໃຫ້ຄະແນນ (ຫົວໜ້າ/ເພື່ອນ/ລູກນ້ອງ) ບໍ່ຕ້ອງກອກ
    const FROM = { sup: 'ຫົວໜ້າສາຍງານ', sub: 'ລູກນ້ອງ', peer: 'HR (ຈາກຄະແນນສະເລ່ຍທີ່ເພື່ອນປະເມີນ)' };
    const iiRows = (its, val) => (g.iiRows || []).map((r, ix) => r.k === 'sac' ? prow('sac', 0, Object.assign({}, its[its.length - 1], { n: ix + 1 }), val) : r.k === 'sup' ? prow('sup', 0, Object.assign({}, sp.groups.find(x => x[0] === 'sup')[1][0], { n: ix + 1 }), sv('sup') && sv('sup')[0]) : `<div class="qrow krow"><div class="qt"><span class="qn">${ix + 1}</span><div class="qtx"><b>${esc(r.t)}</b> ${chip(r.w + '%')}
      <div class="muted small">${r.u ? 'ຫົວໜ່ວຍ: ' + esc(r.u) + (r.tg ? ' · ' : '') : ''}${r.tg ? 'ເປົ້າໝາຍ: ' + esc(r.tg) : ''}</div></div></div><div class="kin muted small">ໃຫ້ຄະແນນໂດຍ ${FROM[r.k] || 'ຄົນອື່ນ'} — ທ່ານບໍ່ຕ້ອງກອກ</div></div>`).join('');
    const roRows = L => L.map((r, i) => `<div class="qrow krow"><div class="qt"><span class="qn">${r.n != null ? r.n : i + 1}</span><div class="qtx"><b>${esc(r.t)}</b> ${chip(r.w + '%')}<div class="muted small">${r.u ? 'ຫົວໜ່ວຍ: ' + esc(r.u) + (r.tg ? ' · ' : '') : ''}${r.tg ? 'ເປົ້າໝາຍ: ' + esc(r.tg) : ''}</div></div></div><div class="kin muted small">ນ້ຳໜັກ 0% — ບໍ່ນັບຄະແນນ, ບໍ່ຕ້ອງກອກ</div></div>`).join('');
    if (n === 5 && !noForm) {
      const its = sp.F.items, cats = [...new Set(its.map(x => x.g))];
      const yrow = (it, i, k) => { const val = sv('v') && sv('v')[i]; return `<div class="qrow krow yrow" data-pitem="v.${i}"><div class="qt"><span class="qn">${k + 1}</span><div class="qtx"><b>${esc(it.t)}</b></div></div>
        <input type="hidden" data-p="v.${i}" value="${val != null ? val : ''}"><div class="rate" role="group" aria-label="${esc(it.t)}">${YEAR_LV.map(l => `<button type="button" data-act="setPct" data-k="v.${i}" data-v="${l[1]}" aria-pressed="${val === l[1]}" ${done ? 'disabled' : ''}><b>${l[1]}</b><small>${l[2]}</small></button>`).join('')}</div>${cmBox('v.' + i, it.t)}</div>`; };
      h += cats.map((c, ci) => sec('y' + ci, ci + 1, esc(c), '', '', its.map((it, i) => [it, i]).filter(x => x[0].g === c).map(([it, i], k) => yrow(it, i, k)).join(''))).join('');
    } else for (const [name, its] of sp.groups) if (its.length && !noKpi && name !== 'sup') h += sec(name, ...SEC[name], name === 'sac' && (g.iiRows || []).length ? iiRows(its, sv(name) && sv(name)[0]) : its.map((it, i) => prow(name, i, it, sv(name) && sv(name)[i])).join(''));
    if (n === 1 && !noKpi && !g.w[3] && (g.iv0 || []).length) h += sec('iv0', 'IV', 'ເສດຖະກິດ ການເມືອງ-ສັງຄົມ', 'ໄຟລ໌ KPI ໃຫ້ນ້ຳໜັກດ້ານນີ້ 0%', '0%', roRows(g.iv0));
    if (!noForm) h += `<section class="card fsec"><div class="fsec-h"><span class="snum">${ic('file')}</span><div class="grow"><h2>ຄຳເຫັນ</h2>${done ? '<div class="muted small">ສົ່ງແລ້ວ — ແກ້ບໍ່ໄດ້. ຖ້າຕ້ອງແກ້ ໃຫ້ HR ເປີດຄືນໃຫ້.</div>' : ''}</div></div><div class="tgrid">${sp.texts.map(t =>
      `<label class="f${t === 'cmt' || sp.texts.length === 1 ? ' wide' : ''}"><span>${TEXT_T[t]}</span><textarea class="in" data-t="${t}" maxlength="2000" ${done ? 'disabled' : ''}>${esc(st[t])}</textarea></label>`).join('')}</div></section>`;
    h += `</div>`;
    if (!done && !noForm) {
      h += `<div class="fbar no-print"><div class="fb-prog"><div class="t" id="fmiss"></div><div class="bar" style="margin-top:6px"><i id="fbar"></i></div></div>
        <button id="fsub" class="btn pri" data-act="formSubmit">${ic('send')} ສົ່ງຟອມ</button></div>`;
      A.after = updLive;
    }
    return h;
  }
  function collectForm() {
    const fm = $('#fm'); if (!fm) return null;
    const n = Number(fm.dataset.n), e = S(fm.dataset.emp), fid = fm.dataset.fid || '', sp = formSpec(n, e, fid), ans = {};
    for (const [name, its] of sp.groups) ans[name] = its.map((_, i) => { const v = $(`[data-p="${name}.${i}"]`, fm).value; return v === '' ? null : Number(v); });
    for (const t of sp.texts) ans[t] = $(`[data-t="${t}"]`, fm).value;
    ans.cm = {}; $$('[data-cm]', fm).forEach(x => { if (x.value.trim()) ans.cm[x.dataset.cm] = x.value; });
    return { n, e, sp, ans, fid };
  }
  function missing(c) {
    const miss = [];
    for (const [name] of c.sp.groups) c.ans[name].forEach((v, i) => { if (v == null || isNaN(v) || v < 0 || v > 100) miss.push(`[data-pitem="${name}.${i}"]`); });
    return miss;
  }
  // ຂໍ້ທີ່ໃຫ້ຄະແນນແລ້ວ ແຕ່ຍັງຂາດຄຳເຫັນທີ່ບັງຄັບ
  const cmMissing = c => c.sp.groups.flatMap(([name]) => c.ans[name].map((v, i) => (v != null && needCm(c.n, v) && !c.ans.cm[name + '.' + i] ? `[data-pitem="${name}.${i}"]` : '')).filter(Boolean));
  function updLive() {
    const c = collectForm(); if (!c) return;
    LSS(draftKey(c.n, c.e.code, c.fid), JSON.stringify(Object.assign({ at: Number($('#fm').dataset.at) }, c.ans)));
    const miss = missing(c), total = c.sp.groups.reduce((a, [, its]) => a + its.length, 0), got = total - miss.length;
    const noCm = cmMissing(c);
    const t = $('#fmiss'); if (t) t.textContent = miss.length || noCm.length ? `ຕອບແລ້ວ ${got} ຈາກ ${total} ຂໍ້` + (miss.length ? ` · ຍັງເຫຼືອ ${miss.length} ຂໍ້` : '') + (noCm.length ? ` · ຂາດຄຳເຫັນ ${noCm.length} ຂໍ້` : '') : `ຕອບຄົບແລ້ວ! ກົດ "ສົ່ງຟອມ" ໄດ້ເລີຍ`;
    const bar = $('#fbar'); if (bar) bar.style.width = (total ? got / total * 100 : 0) + '%';
    const sub = $('#fsub'); if (sub) sub.classList.toggle('ready', !miss.length && !noCm.length);
    $$('#fm .qrow[data-pitem]').forEach(el => {
      const v = $('[data-p]', el).value, has = v !== '' && Number(v) >= 0 && Number(v) <= 100, box = $('[data-cm]', el), must = has && needCm(c.n, Number(v)), ok = has && !(must && box && !box.value.trim());
      if (box) { box.required = must; box.placeholder = must ? '* ຕ້ອງໃສ່ຄຳເຫັນ ສຳລັບຄະແນນນີ້' : 'ຄຳເຫັນ (ບໍ່ບັງຄັບ)'; box.classList.toggle('need', has && !ok); }
      el.classList.toggle('ans', ok); if (ok) el.classList.remove('miss', 'nocm');
      $$('.rate button', el).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
    });
    $$('#fm .fsec[data-sec]').forEach(sec => {
      const rows = $$('.qrow[data-pitem]', sec), k = rows.filter(r => r.classList.contains('ans')).length, sp = $('.sprog', sec);
      if (sp) { sp.textContent = `${k}/${rows.length}`; sp.classList.toggle('full', k === rows.length); }
    });
    const live = $('#live'); if (!live) return;
    const tile = (l, v, m) => `<div class="ftile"><small>${l}</small><b>${v}<span> / ${m}</span></b></div>`;
    if (c.n === 5) {
      const v = c.ans.v.filter(x => x != null), sum = v.reduce((a, b) => a + b, 0), av = miss.length ? null : sum / v.length;
      live.innerHTML = tile('ຄະແນນລວມ', sum, c.ans.v.length * 5) + tile('ສະເລ່ຍ', av == null ? '—' : av.toFixed(2), 5) + `<div class="ftile"><small>ຜົນການປະເມີນ</small><b>${av == null ? '—' : yearLv(av)}</b></div>`; return;
    }
    if (c.n > 1) { const its = c.sp.groups[0][1], tot = miss.length ? null : wavg(c.ans.v, its.map(x => x.w)); live.innerHTML = tile('ຄະແນນລວມຟອມນີ້', tot == null ? '—' : f1d(tot), 100); return; }
    const g = effG(A.B.config, c.e.group, kpiOf(c.e.code)), I = c.sp.items.reduce((s, it, i) => s + (c.ans.i[i] || 0) * it.w / 100, 0);
    const part = (arr, items) => (arr.includes(null) ? null : wavg(arr, items.map(x => x.w)));
    const p3 = part(c.ans.iii, g.iii), p4 = !g.w[3] ? 100 : part(c.ans.iv, g.iv);
    live.innerHTML = tile('ດ້ານ I', f1d(I), g.w[0]) + tile('ດ້ານ III', p3 == null ? '—' : f1d(p3 * g.w[2] / 100), g.w[2]) + (g.w[3] ? tile('ດ້ານ IV', p4 == null ? '—' : f1d(p4 * g.w[3] / 100), g.w[3]) : '')
      + tile('ລວມ ' + (g.w[3] ? 'I+III+IV' : 'I+III'), p3 == null || p4 == null ? '—' : f1d(I + p3 * g.w[2] / 100 + (g.w[3] ? p4 * g.w[3] / 100 : 0)), g.w[0] + g.w[2] + g.w[3]);
  }

  // ---------- results ----------
  function vResList() {
    if (can('results')) return vHr('results');   // ມີສິດເບິ່ງທຸກຄົນ: ໜ້າຜົນມີອັນດຽວ
    const R = A.B.results, me0 = me().code;
    let h = `<h1>ຜົນປະເມີນ</h1>`;
    const mine = R.filter(r => r.emp === me0), subs = R.filter(r => r.emp !== me0);
    if (!mine.length && !subs.length) return h + `<div class="card"><p>ຜົນຈະສະແດງຢູ່ນີ້ ຫຼັງຈາກ HR ປະກາດຜົນ.</p></div>`;
    h += mine.map(resRow).join('');
    if (subs.length) h += `<h2 style="margin-top:16px">ລູກນ້ອງໂດຍກົງ</h2><div class="card">${subs.map(resRow).join('')}</div>`;
    return h;
  }
  const yAvg = r => (r.year.length ? yTot(r, { v: yearMean(r.year.map(y => y.v)) }).avg : null);   // ຄະແນນສະເລ່ຍຟອມປະຈຳປີ (ທຸກຜູ້ປະເມີນ)
  const yTot = (r, y) => yearPlus(y.v, r.yearOnly ? peerVal(r) : null);   // ຄົນທີ່ມີ KPI: ຄະແນນເພື່ອນນັບໃນດ້ານ II ແລ້ວ → ບໍ່ບວກຊ້ຳ
  const gradeBox = r => r.yearOnly ? `<div class="grade none">${yAvg(r) == null ? '—' : yearLv(yAvg(r))[0]}</div>` : `<div class="grade ${r.grade || 'none'}">${r.grade || 'ບໍ່ຄົບ'}</div>`;
  // ກຣາຟແມງມຸມ: ແຕ່ລະແກນ = % ທີ່ໄດ້ຂອງແຕ່ລະສ່ວນ (ສະເພາະສ່ວນທີ່ກຸ່ມນີ້ມີນ້ຳໜັກ)
  const gOfR = r => (r.eg ? Object.assign({}, G(r.group), r.eg) : G(r.group));   // ດ້ານ II/III/IV ຕາມໄຟລ໌ KPI ຂອງຄົນນັ້ນ
  function radar(r) {
    if (r.yearOnly) {
      const v = yAvg(r);
      return `<div class="radar" style="padding-bottom:14px"><div class="rad-h"><span class="rad-g">${v == null ? '—' : yearLv(v)[0]}</span><div><div class="rad-t">${v == null ? '—' : v.toFixed(2) + ' / 5'}</div>
        <div class="small">${v == null ? 'ລໍຖ້າຜູ້ປະເມີນສົ່ງຟອມ' : 'ລະດັບ ' + yearLv(v)}</div></div></div></div>`;
    }
    const g = gOfR(r), sp = g.split, P = r.parts || {}, pc = (v, w) => (v == null ? null : v / w * 100);
    const ax = [['ວຽກງານ (KPI)', pc(r.I, g.w[0]), g.w[0]], ['ຫົວໜ້າປະເມີນ', P.sup, sp.sup], ['ລູກນ້ອງປະເມີນ', P.sub, sp.sub], ['ເພື່ອນປະເມີນ', P.peer, sp.peer],
      ['ເສຍສະຫຼະ', P.sac, sp.sac], ['ລະບຽບວິໄນ', pc(r.III, g.w[2]), g.w[2]], ['ການເມືອງ-ສັງຄົມ', pc(r.IV, g.w[3]), g.w[3]]].filter(a => a[2]);
    const N = ax.length, cx = 200, cy = 158, R = 92;
    const pt = (i, f) => { const a = -Math.PI / 2 + i * 2 * Math.PI / N; return [cx + Math.cos(a) * R * f, cy + Math.sin(a) * R * f]; };
    const val = i => Math.max(0, Math.min(100, ax[i][1] || 0)) / 100;
    const poly = f => ax.map((_, i) => pt(i, typeof f === 'function' ? f(i) : f).map(n => n.toFixed(1)).join(',')).join(' ');
    const grid = [0.25, 0.5, 0.75, 1].map(f => `<polygon points="${poly(f)}" class="rg${f === 1 ? ' out' : ''}"/>`).join('');
    const spokes = ax.map((_, i) => { const [x, y] = pt(i, 1); return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" class="rs"/>`; }).join('');
    const dots = ax.map((_, i) => { const [x, y] = pt(i, val(i)); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" class="rdot"/>`; }).join('');
    const labels = ax.map((a, i) => {
      const [x, y] = pt(i, 1.2), anc = x < cx - 5 ? 'end' : x > cx + 5 ? 'start' : 'middle', y0 = y < cy - R ? y - 14 : y > cy + R * 0.9 ? y + 4 : y - 4;
      return `<text x="${x.toFixed(1)}" y="${y0.toFixed(1)}" text-anchor="${anc}" class="rl">${esc(a[0])}<tspan x="${x.toFixed(1)}" dy="16" class="rv">${a[1] == null ? '—' : f1d(a[1]) + '%'}</tspan></text>`;
    }).join('');
    const label = ax.map(a => `${a[0]} ${a[1] == null ? 'ບໍ່ມີ' : f1d(a[1]) + '%'}`).join(', ');
    return `<div class="radar"><div class="rad-h"><span class="rad-g">${esc(r.grade || '—')}</span><div><div class="rad-t">${f1d(r.total)}${r.total == null ? '' : '%'}</div>
      <div class="small">${r.grade ? 'ລະດັບ ' + esc(r.grade) + ' — ' + esc(gradeText(r.grade)) : 'ຜົນຍັງບໍ່ຄົບ'}</div></div></div>
      <svg viewBox="-24 0 448 320" role="img" aria-label="${esc(label)}">${grid}${spokes}<polygon points="${poly(val)}" class="rd"/>${dots}${labels}</svg></div>`;
  }
  const resRow = r => `<a class="list-row" href="#res/${esc(r.emp)}" style="color:inherit;text-decoration:none">${gradeBox(r).replace('grade ', 'grade sm ')}
    <div class="grow"><b>${esc(r.name)}</b><div class="muted">${esc(r.dept)} · ${esc((G(r.group) || {}).name)}</div></div><b>${r.yearOnly ? (yAvg(r) == null ? '—' : yAvg(r).toFixed(2) + ' / 5') : r.total == null ? '—' : f1d(r.total) + '%'}</b></a>`;
  // ເພື່ອນປະເມີນຄົບຂັ້ນຕ່ຳ (5 ຄົນ) ແລະ HR ບໍ່ໄດ້ກອກເອງ → ຊ່ອງຂຶ້ນຄ່າສະເລ່ຍເອງ ໂດຍບໍ່ຕ້ອງບັນທຶກ; ມີຄົນປະເມີນເພີ່ມ ກໍປ່ຽນຕາມ
  const peerAuto = r => r.peerHR == null && r.peerAvg != null && !r.peerShort;
  const peerVal = r => (r.peerHR != null ? r.peerHR : peerAuto(r) ? r.peerAvg : null);
  const peerChip = r => (peerAuto(r) ? chip('ອັດຕະໂນມັດ · ສະເລ່ຍ ' + r.n.peer + ' ຄົນ', 'teal') : r.peerHR != null ? chip('HR ກອກແລ້ວ', 'ok') : '');
  function resBody(r, edit) {
    const g = gOfR(r), sp = g.split, P = r.parts, cm = key => cmLine(r.f1 && r.f1.cm, key);
    // HR ກອກຄະແນນເພື່ອນຮ່ວມງານ ໄດ້ເລີຍໃນແຖວນີ້ (ບໍ່ຕ້ອງໄປໜ້າອື່ນ) — ສະເພາະໜ້າຜົນ, ບໍ່ອອກໃນໜ້າພິມ
    const peerEdit = edit && can('progress') && openRound() && (kpiOf(r.emp) || {}).status === 'ok';
    const peerCell = () => (peerEdit ? `<div class="no-print" style="display:flex;gap:6px;justify-content:flex-end;flex-wrap:wrap;align-items:center"><input id="peerv" class="in" type="number" min="0" max="100" step="0.1" inputmode="decimal" value="${peerVal(r) == null ? '' : peerVal(r)}" placeholder="HR ກອກ %" style="max-width:110px">${peerAuto(r) ? '<span class="muted small">ອັດຕະໂນມັດ (' + r.n.peer + ' ຄົນ)</span>' : ''}${r.peerAvg == null || peerAuto(r) ? '' : `<button class="btn sm" data-act="peerAvg" data-v="${r.peerAvg}">ໃຊ້ສະເລ່ຍ ${f1d(r.peerAvg)}%</button>`}<button class="btn pri sm" data-act="peerSave" data-emp="${esc(r.emp)}">ບັນທຶກ</button></div>` : '');
    const part = (k, t) => sp[k] ? `<tr><td style="padding-left:20px">${t} (${sp[k]}%)${k === 'sac' ? cm('sac.0') : ''}</td><td></td><td class="n">${k === 'peer' && peerCell() ? peerCell() : P[k] != null ? f1d(P[k]) + '%' : (r.few[k] ? '<span class="muted">ຂໍ້ມູນໜ້ອຍເກີນໄປ</span>' : '<span class="muted">ບໍ່ມີຂໍ້ມູນ</span>')}</td></tr>` : '';
    const listRows = (key, its) => its.map((it, i) => `<tr><td style="padding-left:20px">${it.n != null ? it.n + '. ' : ''}${esc(it.t)}${cm(key + '.' + i)}</td><td class="n">${it.w}%</td><td class="n">${r.f1 && r.f1[key] && r.f1[key][i] != null ? r.f1[key][i] + '%' : '—'}</td></tr>`).join('');
    // ດ້ານ II: ຖ້າໄຟລ໌ KPI ມີແຖວ → ສະແດງຕາມແຖວ Excel (ເລກຂໍ້ + ຊື່ + ນ້ຳໜັກ); ບໍ່ດັ່ງນັ້ນສະແດງຕາມແຫຼ່ງຄະແນນ
    const rowSc = k => (P[k] != null ? f1d(P[k]) + '%' : '<span class="muted">ບໍ່ມີຂໍ້ມູນ</span>');
    const iiPart = () => g.iiRows ? g.iiRows.map((x, ix) => `<tr><td style="padding-left:20px">${ix + 1}. ${esc(x.t)}${x.k === 'peer' && r.peerHR != null ? ' <span class="muted small">(HR ກອກ)</span>' : ''}${x.k === 'sac' || x.k === 'sup' ? cm(x.k + '.0') : ''}</td><td class="n">${x.w}%</td><td class="n">${x.k === 'peer' && peerCell() ? peerCell() : x.k ? rowSc(x.k) : '—'}</td></tr>`).join('') : part('sup', 'ຫົວໜ້າສາຍງານ') + part('sub', 'ລູກນ້ອງ') + part('peer', 'ເພື່ອນຮ່ວມງານ') + part('sac', 'ຄວາມເສຍສະຫຼະ');
    // ແຖວຫົວດ້ານ: ຄະແນນທີ່ໄດ້ / ນ້ຳໜັກ (ແລະ % ຂອງດ້ານ — ເທົ່າກັບກຣາຟ); ແຖວຂໍ້: % ຂອງຂໍ້
    const sec = (pts, w) => (pts == null || !w ? '—' : `<b>${f1d(pts)}</b> / ${w} <span class="muted small">(${f1d(pts / w * 100)}%)</span>`);
    let h = `<div class="scroll"><table class="tbl"><thead><tr><th>ດ້ານ</th><th class="n">ນ້ຳໜັກ</th><th class="n">ຄະແນນ</th></tr></thead><tbody>
      <tr><td><b>I. ຄວາມສາມາດ ແລະ ຂອບເຂດວຽກງານ</b></td><td class="n">${g.w[0]}%</td><td class="n">${sec(r.I, g.w[0])}</td></tr>
      ${r.items.map((it, i) => `<tr><td style="padding-left:20px">${it.n != null ? it.n + '. ' : ''}${esc(it.t)}${cm('i.' + i)}</td><td class="n">${it.w}%</td><td class="n">${r.f1 ? r.f1.i[i] + '%' : '—'}</td></tr>`).join('')}
      <tr><td><b>II. ${esc(g.iiName)}</b></td><td class="n">${g.w[1]}%</td><td class="n">${r.f1 ? sec(r.II, g.w[1]) : '—'}</td></tr>
      ${iiPart()}
      <tr><td><b>III. ລະບຽບວິໄນ</b></td><td class="n">${g.w[2]}%</td><td class="n">${sec(r.III, g.w[2])}</td></tr>
      ${listRows('iii', g.iii)}
      ${g.w[3] ? `<tr><td><b>IV. ເສດຖະກິດ ການເມືອງ-ສັງຄົມ</b></td><td class="n">${g.w[3]}%</td><td class="n">${sec(r.IV, g.w[3])}</td></tr>${listRows('iv', g.iv)}` : (g.iv0 || []).length ? `<tr><td><b>IV. ເສດຖະກິດ ການເມືອງ-ສັງຄົມ</b></td><td class="n">0%</td><td class="n">—</td></tr>${(g.iv0).map(x => `<tr><td style="padding-left:20px">${x.n != null ? x.n + '. ' : ''}${esc(x.t)}</td><td class="n">0%</td><td class="n">—</td></tr>`).join('')}` : ''}
      <tr><td><b>ລວມ</b></td><td class="n">${g.w.reduce((s, v) => s + v, 0)}%</td><td class="n"><b>${r.total == null ? '—' : f1d(r.total) + '%'}</b></td></tr></tbody></table></div>`;
    if (r.redistributed) h += `<p class="muted small">ໝາຍເຫດ: ບາງແຫຼ່ງໃນດ້ານ II ບໍ່ມີຄົນປະເມີນ — ນ້ຳໜັກຂອງແຫຼ່ງນັ້ນ ແບ່ງໃຫ້ແຫຼ່ງອື່ນຕາມສັດສ່ວນ.</p>`;
    if (r.f1) h += ['str', 'imp', 'cmt'].filter(t => r.f1[t]).map(t => `<p><b>${TEXT_T[t]}:</b> ${esc(r.f1[t])}</p>`).join('');
    return h;
  }
  // ຟອມປະຈຳປີ (1–5): ຜົນແຍກຈາກ KPI — ລາຍໝວດ, ລາຍຂໍ້, ຄຳເຫັນ
  function yearCard(r) {
    const F = A.B.config.forms.find(f => f.kind === 'year');
    return !F ? '' : (r.year || []).map(y => {
      const cats = [...new Set(F.items.map(x => x.g))], T = yTot(r, y), num = x => (Number.isInteger(x) ? x : x.toFixed(2));
      const n0 = y.v.length, S0 = yearPlus(y.v, null), sumRow = (t, how, v) => `<tr><td><b>${t}</b>${how ? ` <span class="muted small">(${how})</span>` : ''}</td><td class="n"><b>${v}</b></td></tr>`;
      return `<div class="card"><div class="card-h">${ic('file')}<h3>${esc(F.name)}</h3>${chip(yearLv(T.avg), 'teal')}</div>
        <p class="muted small">${can('results') ? `ຜູ້ປະເມີນ: ${esc(nm(y.by))} · ${fdate(y.at)} · ` : y.n > 1 ? `ສະເລ່ຍຈາກຜູ້ປະເມີນ ${y.n} ຄົນ · ` : ''}ບໍ່ນັບເຂົ້າຄະແນນ KPI</p>
        <table class="tbl"><tbody>${cats.map((c, ci) => { const L = F.items.map((it, i) => [it.t, y.v[i], it.g, i]).filter(x => x[2] === c);
          return `<tr><td><b>${ci + 1}. ${esc(c)}</b></td><td class="n"><b>${(L.reduce((a, x) => a + x[1], 0) / L.length).toFixed(2)}</b></td></tr>` + L.map(([t, v, , i], k) => `<tr><td style="padding-left:20px">${k + 1}. ${esc(t)}${cmLine(y.cm, 'v.' + i)}</td><td class="n">${num(v)}</td></tr>`).join(''); }).join('')}
        ${sumRow(`ລວມ ${n0} ຂໍ້`, '', `${num(S0.sum)}/${S0.max}`)}
        ${!r.yearOnly ? '' : sumRow(`ຂໍ້ທີ ${n0 + 1}. ຄະແນນເພື່ອນຮ່ວມງານ`, T.pt == null ? 'ຍັງບໍ່ມີ — ຍັງບໍ່ບວກ' : r.peerHR != null ? 'HR ກອກ' : 'ສະເລ່ຍຟອມເພື່ອນຮ່ວມງານ ' + r.n.peer + ' ຄົນ', T.pt == null ? '—' : T.pt.toFixed(2) + '/5')}
        ${T.pt == null ? '' : sumRow(`ລວມ ${n0 + 1} ຂໍ້`, `${num(S0.sum)} + ${T.pt.toFixed(2)}`, `${num(T.sum)}/${T.max}`)}
        ${sumRow('ຄະແນນສະເລ່ຍ', `${num(T.sum)} ÷ ${T.max / 5}`, T.avg.toFixed(2))}</tbody></table>
        ${y.note ? `<p><b>ຄຳເຫັນ:</b> ${esc(y.note)}</p>` : ''}</div>`;
    }).join('');
  }
  // ຄະແນນເພື່ອນຮ່ວມງານ ຂອງຄົນທີ່ໃຊ້ຟອມປະຈຳປີ (ຄົນທີ່ມີ KPI ເຫັນໃນດ້ານ II ຢູ່ແລ້ວ)
  function yearPeer(r, edit) {
    if (!r.yearOnly) return '';
    const v = peerVal(r);
    return `<div class="card"><div class="card-h">${ic('users')}<h3>ຄະແນນເພື່ອນຮ່ວມງານ</h3><b>${v == null ? '—' : p5(v) + ' / 5'}</b></div>
      <p class="muted small">${r.peerHR != null ? 'HR ກອກ' : v != null ? 'ອັດຕະໂນມັດ — ສະເລ່ຍຈາກເພື່ອນ ' + r.n.peer + ' ຄົນ' : 'HR ຍັງບໍ່ໄດ້ໃສ່'} · ${v == null ? 'ຍັງບໍ່ໄດ້ບວກເຂົ້າຄະແນນສະເລ່ຍ 1–5' : 'ບວກເປັນຂໍ້ທີ 22 ຂອງຟອມ KPI ລວມແລ້ວ (100% = 5 ຄະແນນ)'}</p>
      ${edit && peerRows([r]).length ? `<div class="row no-print" style="gap:6px;flex-wrap:wrap"><input id="peerv" class="in" type="number" min="0" max="100" step="0.1" inputmode="decimal" aria-label="ຄະແນນເພື່ອນຮ່ວມງານ %" value="${v == null ? '' : v}" placeholder="% (0–100)" style="max-width:120px"><button class="btn pri sm" data-act="peerSave" data-emp="${esc(r.emp)}">ບັນທຶກ</button></div>` : ''}</div>`;
  }
  // ຜູ້ໃຊ້ທົ່ວໄປ: ຄະແນນທຸກຟອມ ບໍ່ມີຊື່ຜູ້ປະເມີນ (server ບໍ່ສົ່ງຊື່ມາ). ຟອມ KPI ລວມ ມີບັດຂອງມັນເອງແລ້ວ
  function anonScores(r) {
    const L = r.forms || [], name = x => (x.form > 1 && (A.B.config.forms.find(f => f.id === x.fid) || {}).name) || FORM_NAME[x.form];
    if (!L.length) return '';
    return `<div class="card"><div class="card-h">${ic('list')}<h3>ຄະແນນແຕ່ລະຟອມ</h3></div><p class="muted small">ບໍ່ສະແດງຊື່ຜູ້ປະເມີນ</p>${L.map((x, i) => {
      const same = L.filter(y => name(y) === name(x)).length, k = L.slice(0, i + 1).filter(y => name(y) === name(x)).length;
      const row = `<span class="grow">${esc(name(x))}${same > 1 ? ` <span class="muted small">(ໃບທີ ${k})</span>` : ''}${x.n ? ` <span class="muted small">(ສະເລ່ຍຈາກ ${x.n} ຄົນ)</span>` : ''}${x.form === 1 ? '<div class="muted small">ຍັງບໍ່ລວມຄະແນນເພື່ອນ</div>' : ''}</span>${chip(scT(x.form, x.sc, r.yearOnly), 'ok')}`, det = ansDetail(x, r.yearOnly);   // ຟອມເພື່ອນ: ຫົວຂໍ້ຍ່ອຍ + ຄະແນນຍ່ອຍ
      return det ? `<details class="wp-r" open><summary class="tap" style="flex-wrap:nowrap">${row}</summary>${det}</details>` : `<div class="row" style="border-top:1px solid var(--line);padding:6px 0">${row}</div>`;
    }).join('')}</div>`;
  }
  // HR: ຄະແນນແຕ່ລະຟອມ ແຍກຜູ້ປະເມີນ (ສະເພາະຄົນທີ່ມີສິດເບິ່ງຜົນ)
  function formScores(emp) {
    const H = A.B.hr;
    if (!H || !can('results')) return '';
    const L = (H.evals || []).filter(x => x.emp === emp);
    if (!L.length) return '';
    const rows = L.map(x => { const a = H.answers.find(q => q.status === 'sub' && q.form === x.form && q.emp === emp && q.by === x.by && (x.form === 1 || q.fid === x.fid)); return { x, a }; }).sort((p, q) => p.x.form - q.x.form);
    const fname = x => (x.form > 1 && (A.B.config.forms.find(f => f.id === x.fid) || {}).name) || FORM_NAME[x.form];
    return `<div class="card"><div class="card-h">${ic('list')}<h3>ຄະແນນແຕ່ລະຟອມ (ແຍກຜູ້ປະເມີນ)</h3></div>${rows.map(({ x, a }) => `<div class="row" style="border-top:1px solid var(--line);padding:6px 0">
      <span class="grow">${esc(fname(x))}${x.form === 1 || x.form === 5 ? ' <span class="muted small">(ຄະແນນລວມຕາມຟອມທີ່ຜູ້ນີ້ກອກ — ບໍ່ມີຄະແນນເພື່ອນ)</span>' : ''}<div class="muted small">ໂດຍ ${esc(nm(x.by))}</div></span>${a ? chip(scT(x.form, a.sc, isY(emp)), 'ok') : chip('ຍັງບໍ່ສົ່ງ', 'grey')}</div>`).join('')}</div>`;
  }
  function vRes(emp) {
    const r = A.B.results.find(x => x.emp === emp);
    const back = can('results') ? '#hr/results' : '#res';
    if (!r) return `<a class="back" href="${back}">${ic('back')} ກັບຄືນ</a><div class="card"><p>ຍັງບໍ່ມີຜົນ</p></div>`;
    return `<a class="back" href="${back}">${ic('back')} ${can('results') ? 'ກັບໄປ ຜົນຂອງທຸກຄົນ' : 'ກັບໄປ ຜົນປະເມີນ'}</a><h1>${esc(r.name)}</h1><p class="muted">${esc(r.dept)} · ກຸ່ມ ${esc(G(r.group).name)} · ${esc(A.B.round.name)}</p>
      <div class="card">${radar(r)}
      ${r.grade || r.yearOnly ? '' : '<p class="muted">ຍັງບໍ່ຄົບ: ຍັງບໍ່ມີໄຟລ໌ KPI ຫຼື ຜູ້ປະເມີນຍັງບໍ່ໄດ້ສົ່ງຟອມປະເມີນລວມ</p>'}</div>
      ${r.yearOnly ? '' : `<div class="card">${resBody(r, true)}</div>`}${yearCard(r)}${yearPeer(r, true)}${can('results') ? formScores(emp) + `<a class="btn block no-print" href="#print/${esc(emp)}">${ic('print')} ພິມຟອມ (A4)</a>` : anonScores(r)}`;
  }
  // ຊື່ຜູ້ເຊັນ HR: ຈາກລາຍຊື່ພະນັກງານ ຕຳແໜ່ງ "ຫົວໜ້າ…ບຸກຄະລາກອນ" (ບໍ່ຂຽນຊື່ຄົນໄວ້ໃນໂຄດ)
  const hrSigner = () => (A.B.staff.find(s => s.active !== false && /^ຫົວ(ໜ|ຫນ)້າ.*(ບຸກຄະລາກອນ|HR)/.test(s.pos || '')) || {}).name || '';
  function vPrint(emp) {
    const r = A.B.results.find(x => x.emp === emp), e = S(emp);
    if (!r || !e || !can('results')) return notFound();   // ພິມໄດ້ສະເພາະຜູ້ມີສິດ "ຜົນ" (HR)
    return `<div class="no-print row" style="margin-bottom:12px"><a class="back grow" href="#res/${esc(emp)}">← ກັບຄືນ</a><button class="btn pri" data-act="print">${ic('print')} ພິມ</button></div>
      <div class="card"><img class="lh top" src="${LETTERHEAD.top}" alt="LaoTai Group"><div style="text-align:center"><h2 style="margin-top:10px">${r.yearOnly ? 'ແບບຟອມປະເມີນພະນັກງານປະຈຳປີ' : 'ແບບຟອມປະເມີນຜົນການປະຕິບັດວຽກ (KPI)'}</h2>
      <p>${esc(A.B.round.name)}</p></div>
      <p>ຊື່ ແລະ ນາມສະກຸນ: <b>${esc(e.name)}</b> &nbsp; ລະຫັດ: ${esc(e.code)}<br>ຕຳແໜ່ງ: ${esc(e.pos)} &nbsp; ພະແນກ: ${esc(e.dept)} &nbsp; ກຸ່ມ: ${esc(G(e.group).name)}</p>
      ${r.yearOnly ? yearCard(r) + yearPeer(r) : resBody(r)}
      <p><b>ຜົນການປະເມີນ:</b> ${r.yearOnly ? (yAvg(r) == null ? '—' : scT(5, yAvg(r))) : r.total == null ? '—' : f1d(r.total) + '%'} ${r.grade ? '— ລະດັບ ' + r.grade + ' (' + esc(gradeText(r.grade)) + ')' : ''}</p>
      <div class="sign"><div>ຫົວໜ້າ HR<br><br><br>${esc(hrSigner())}</div><div>ຫົວໜ້າສາຍງານ<br>(ຜູ້ປະເມີນ)<br><br>${esc(r.yearOnly && r.year.length ? r.year.map(y => nm(y.by)).join(', ') : nm(ownerOf(e)))}</div><div>ພະນັກງານ<br>(ຜູ້ຮັບການປະເມີນ)<br><br>${esc(e.name)}</div></div><img class="lh bot" src="${LETTERHEAD.bot}" alt=""></div>`;
  }

  // ---------- HR ----------
  // [tab, ຊື່, ສິດທີ່ຕ້ອງມີ]
  // ລຳດັບຕາມຂັ້ນຕອນວຽກ (ເລກ 1–6 ໃນເມນູ); ສິດ ຢູ່ທ້າຍ ບໍ່ມີເລກ. ຜົນ+ສະຫຼຸບຝ່າຍ ແລະ ຟອມ+ຕັ້ງຄ່າ ລວມເປັນອັນດຽວ (ສະຫຼັບດ້ວຍ seg)
  const HR_TABS = [['work', 'ມອບໝາຍ', 'peers'], ['map', 'ໃຜປະເມີນໃຜ', 'peers'], ['progress', 'ຕິດຕາມງານຄ້າງ', 'progress'], ['peerv', 'ໃສ່ຄະແນນເພື່ອນ', 'progress'],
    ['results', 'ຜົນປະເມີນ', 'results'], ['round', 'ຮອບປະເມີນ', 'round'], ['staff', 'ພະນັກງານ', 'staff'], ['forms', 'ຟອມ ແລະ ນ້ຳໜັກ', 'config'], ['roles', 'ສິດ ແລະ ໜ້າທີ່', 'roles']];
  // ຈັດກຸ່ມເມນູ (ຊ້າຍ + ໜ້າ ຈັດການ): ວຽກຫຼັກຕາມຂັ້ນຕອນ → ຕັ້ງຄ່າ
  const HR_GROUPS = [['ການປະເມີນ', ['work', 'map', 'progress', 'peerv', 'results']], ['ຕັ້ງຄ່າ', ['round', 'staff', 'forms', 'roles']]];
  const TAB_IC = { progress: 'pulse', staff: 'users', roles: 'shield', work: 'target', map: 'users', results: 'chart', round: 'cal', forms: 'file', peerv: 'check' };
  const TAB_OF = { who: 'progress', import: 'staff', heads: 'staff', sum: 'results', config: 'forms', peerno: 'peerv', peerby: 'peerv' };   // ໜ້າຍ່ອຍ → ເມນູທີ່ມັນຢູ່
  const hrTabs = () => HR_TABS.filter(t => can(t[2]) && (t[0] !== 'peerv' || can('results')));   // ໜ້າໃສ່ຄະແນນເພື່ອນ ໃຊ້ຂໍ້ມູນຜົນຂອງທຸກຄົນ
  const hrGroups = tabs => HR_GROUPS.map(([g, ks]) => [g, ks.map(k => tabs.find(t => t[0] === k)).filter(Boolean)]).filter(([, L]) => L.length);
  const seg = (L, cur) => `<div class="seg no-print" role="tablist">${L.map(([k, t]) => `<a role="tab" href="#hr/${k}" class="${k === cur ? 'on' : ''}" ${k === cur ? 'aria-selected="true"' : ''}>${t}</a>`).join('')}</div>`;
  function hrHub(tabs) {
    const B = A.B, r = B.round, owe = Object.keys(owing()).length;
    const note = {
      staff: B.staff.filter(s => s.active !== false).length + ' ຄົນ', forms: B.config.forms.length + ' ຟອມ', work: 'ອັບໂຫລດ KPI · ມອບໝາຍ', map: 'ແກ້ / ລຶບ / ເພີ່ມ ຜູ້ປະເມີນ',
      round: r ? r.name + ' · ' + ROUND_ST[r.status] : 'ຍັງບໍ່ມີຮອບ', progress: !B.hr ? '' : owe ? 'ຄ້າງວຽກ ' + owe + ' ຄົນ' : 'ບໍ່ມີໃຜຄ້າງ',
      peerv: B.results ? ((n) => (n ? 'ຍັງບໍ່ກອກ ' + n + ' ຄົນ' : ''))(peerRows(B.results).filter(r => peerVal(r) == null).length) : '', results: 'ລາຍຄົນ · ສະຫຼຸບຝ່າຍ', roles: B.roles.length + ' ບົດບາດ'
    };
    const tile = ([k, t]) => `<a class="tile${(k === 'progress' && owe) || (k === 'peerv' && note.peerv) ? ' warn' : ''}" href="#hr/${k}"><span class="tic">${ic(TAB_IC[k])}</span><b>${t}</b><span class="muted small">${esc(note[k] || '')}</span></a>`;
    return `<h1>ຈັດການ</h1>` + hrGroups(tabs).map(([g, L]) => `<h2 class="hub-g">${g}</h2><div class="hub">${L.map(tile).join('')}</div>`).join('');
  }
  function vHr(tab, arg) {
    const tabs = hrTabs();
    if (!tabs.length) return notFound();
    if (!tab) return hrHub(tabs);
    if (tab === 'peers' || tab === 'peer') { tab = 'work'; arg = undefined; }   // ໜ້າເກົ່າ "ໃຜປະເມີນໃຜ" ຖືກລວມເຂົ້າ "ມອບໝາຍ"
    const cur = TAB_OF[tab] || tab, T = tabs.find(t => t[0] === cur);
    if (!T) return notFound();
    // ຈໍແຄບ: ປຸ່ມກັບໄປເມນູ + ຫົວຂໍ້; ຈໍກວ້າງ: ແຖບເມນູ. ໜ້າຍ່ອຍ (ແກ້ໄຂ, ນຳເຂົ້າ...) ມີປຸ່ມກັບຂອງມັນເອງ
    const sub = arg || tab === 'who' || tab === 'import' || tab === 'heads';
    let h = `<div class="tabs hr-tabs no-print">${tabs.map(([k, t]) => `<a href="#hr/${k}" class="${cur === k ? 'on' : ''}">${ic(TAB_IC[k])} ${t}</a>`).join('')}</div>`;
    if (!sub) h += `<a class="back hr-back no-print" href="#hr">${ic('back')} ຈັດການ</a><h1 class="no-print">${T[1]}</h1>`;
    if (cur === 'results' && !sub) h += seg([['results', 'ລາຍຄົນ'], ['sum', 'ສະຫຼຸບຝ່າຍ']], tab);
    if (cur === 'forms' && !sub) h += seg([['forms', 'ຟອມ'], ['config', 'ນ້ຳໜັກ ແລະ ອື່ນໆ']], tab);
    if (cur === 'peerv') h += seg([['peerv', 'ໃສ່ຄະແນນ'], ['peerno', 'ຍັງໃສ່ບໍ່ໄດ້ ' + peerNo(A.B.results).length], ['peerby', 'ໃຜໃຫ້ຄະແນນ']], tab);
    const V = { progress: hrProgress, who: hrWho, staff: arg ? hrStaffEdit : hrStaff, import: hrImport, heads: hrHead, results: hrResults, sum: hrSum, round: hrRound, work: hrWork, map: () => `<div class="card wmap">${wPanel() || '<p class="muted">ຍັງບໍ່ມີຮອບປະເມີນທີ່ເປີດຢູ່</p>'}</div>`, peerv: hrPeerv, peerno: () => peerMissing(A.B.results), peerby: () => peerCard(A.B.results), forms: hrForms, config: hrConfig, roles: arg ? hrRoleEdit : hrRoles }[tab];
    return h + (V ? V(arg) : '');
  }
  const evaluated = () => A.B.staff.filter(s => s.active !== false && G(s.group));
  function deptFilter() {
    const depts = [...new Set(evaluated().map(s => s.dept))].sort();
    return `<div class="row" style="margin-bottom:10px"><select class="in grow" id="hr-dept" style="min-width:160px"><option value="">ທຸກພະແນກ</option>
      ${depts.map(d => `<option ${A.hrDept === d ? 'selected' : ''}>${esc(d)}</option>`).join('')}</select>
      <label class="check"><input type="checkbox" id="hr-todo" ${A.hrTodo ? 'checked' : ''}> ສະເພາະທີ່ຍັງບໍ່ຄົບ</label></div>`;
  }
  // ໃຜຍັງຄ້າງຫຍັງ (ຄິດຈາກ progress + ລາຍການຄຳຕອບ)
  // ຜູ້ປະເມີນແຕ່ລະຄົນ: ມອບໝາຍທັງໝົດ / ສົ່ງແລ້ວ / ຍັງຄ້າງ (ລາຍການ)
  function evalStats() {
    const H = A.B.hr, st = {};
    if (!H) return st;
    const sent = new Set(H.answers.filter(a => a.status === 'sub').map(a => [a.form, a.emp, a.by, a.fid || ''].join('|')));
    for (const x of H.evals || []) {
      const s = (st[x.by] = st[x.by] || { n: 0, done: 0, todo: [] }), kpiOk = x.form !== 1 || (kpiOf(x.emp) || {}).status === 'ok';
      s.n++;
      if (sent.has([x.form, x.emp, x.by, x.form === 1 ? '' : x.fid || ''].join('|'))) s.done++;
      else s.todo.push(((x.form > 1 && (A.B.config.forms.find(f => f.id === x.fid) || {}).name) || FORM_NAME[x.form]) + ': ' + (nm(x.emp)) + (kpiOk ? '' : ' (ຍັງບໍ່ມີ KPI)'));
    }
    return st;
  }
  function owing() {
    const owe = {};
    if (!A.B.hr || !A.B.round || A.B.round.status !== 'eval') return owe;
    for (const [c, s] of Object.entries(evalStats())) if (s.todo.length) owe[c] = s.todo;
    return owe;
  }
  function hrProgress() {
    const H = A.B.hr;
    if (!H) return `<div class="card"><p>ຍັງບໍ່ມີຮອບປະເມີນ — <a href="#hr/round">ສ້າງຮອບ</a></p></div>`;
    const P = H.progress, N = P.length, cnt = f => P.filter(f).length;
    // ຄົນທີ່ໃຊ້ແຕ່ຟອມປະຈຳປີ ບໍ່ຕ້ອງມີ KPI/ຟອມ 1–2; ຟອມດ້ານ II ນັບສະເພາະຄົນທີ່ຖືກມອບໝາຍ (ໄຟລ໌ KPI ທີ່ມີແຖວຫົວໜ້າ ກອກໃນຟອມ 1 ແລ້ວ)
    const yo = p => p.kpi !== 'ok' && p.f5 && p.f5.of > 0, need2 = new Set((H.evals || []).filter(x => x.form === 2).map(x => x.emp)), head = p => p.f1 && (p.f2 || !need2.has(p.emp));
    const KP = P.filter(p => !yo(p)), kn = KP.length;
    const full = p => (yo(p) || (p.kpi === 'ok' && head(p))) && p.f3.done >= p.f3.of && (!p.f4 || p.f4.done >= p.f4.of) && (!p.f5 || p.f5.done >= p.f5.of);
    const kOk = cnt(p => p.kpi === 'ok'), f12 = KP.filter(head).length, f3n = cnt(p => p.f3.of), f3d = cnt(p => p.f3.of && p.f3.done >= p.f3.of),
      f4n = cnt(p => p.f4), f4d = cnt(p => p.f4 && p.f4.done >= p.f4.of), noPeer = cnt(p => !p.f3.of);
    let h = `<div class="card-h"><h2>${esc(A.B.round.name)}</h2>${chip(ROUND_ST[A.B.round.status], 'teal')}</div><div class="stats">
      ${stat('ມີ KPI ແລ້ວ', 'file', `${kOk}<small> / ${kn}</small>`, (kn - kOk ? `ຍັງເຫຼືອ ${kn - kOk} ຄົນ` : 'ຄົບທຸກຄົນ') + (N - kn ? ` · ຟອມ KPI ລວມ ${N - kn} ຄົນ` : ''), kn ? kOk / kn : 0)}
      ${stat('ຫົວໜ້າປະເມີນ', 'shield', `${f12}<small> / ${kn}</small>`, 'ສົ່ງຄົບທຸກຟອມທີ່ມອບໝາຍ', kn ? f12 / kn : 0)}
      ${stat('ເພື່ອນປະເມີນ', 'users', `${f3d}<small> / ${f3n}</small>`, noPeer ? `${noPeer} ຄົນ ຍັງບໍ່ມີເພື່ອນ` : 'ຄົນທີ່ເພື່ອນສົ່ງຄົບ', f3n ? f3d / f3n : 0)}
      ${stat('ລູກນ້ອງປະເມີນ', 'pulse', `${f4d}<small> / ${f4n}</small>`, 'ຫົວໜ້າທີ່ລູກນ້ອງສົ່ງຄົບ', f4n ? f4d / f4n : 0)}</div>`;
    if (H.stale) h += `<div class="alert row" style="gap:8px"><span class="grow"><b>ມີຄຳຕອບເກົ່າ ${H.stale} ອັນ</b> ຂອງຟອມທີ່ຖືກລຶບ/ບໍ່ໄດ້ມອບໝາຍແລ້ວ — ບໍ່ນັບຄະແນນ</span><button class="btn sm" data-act="answersPurge">ລ້າງຄຳຕອບເກົ່າ</button></div>`;
    const noSup = KP.filter(p => p.noSup);
    if (noSup.length) h += `<details class="alert"><summary><b>${noSup.length} ຄົນ ຍັງບໍ່ໄດ້ເລືອກຜູ້ປະເມີນລວມ</b> (ໃຫ້ຄະແນນລວມ) — <a href="#hr/work/easy">ໄປເລືອກ</a></summary><p class="small" style="margin:8px 0 0">${noSup.map(p => esc(nm(p.emp))).join(', ')}</p></details>`;
    h += deptFilter();
    const ES = evalStats(), EK = Object.keys(ES).filter(c => (!A.hrDept || (S(c) || {}).dept === A.hrDept) && (!A.hrTodo || ES[c].todo.length)).sort((a, b) => ES[b].todo.length - ES[a].todo.length || nm(a).localeCompare(nm(b)));
    const nPend = Object.values(ES).filter(s => s.todo.length).length;
    h += `<div class="card"><div class="card-h">${ic('users')}<h3>ຜູ້ປະເມີນ — ເຮັດແລ້ວ / ທັງໝົດ</h3>${chip(nPend ? 'ຍັງຄ້າງ ' + nPend + ' ຄົນ' : 'ບໍ່ມີໃຜຄ້າງ', nPend ? 'warn' : 'ok')}</div>
      ${EK.map(c => { const s = ES[c], ok = !s.todo.length; return `<details style="border-top:1px solid var(--line);padding:6px 0"><summary class="row tap"><b class="grow">${esc(nm(c))}</b><span class="muted small">${esc((S(c) || {}).dept || '')}</span>${chip(s.done + '/' + s.n, ok ? 'ok' : 'warn')}</summary>
        ${ok ? '<div class="muted small">ສົ່ງຄົບແລ້ວ</div>' : `<div class="muted small">ຍັງຄ້າງ: ${s.todo.map(esc).join(' · ')}</div>`}</details>`; }).join('') || '<p class="muted">ຍັງບໍ່ມີການມອບໝາຍ ຫຼື ບໍ່ມີລາຍການ</p>'}</div>`;
    const rows = P.filter(p => (!A.hrDept || S(p.emp).dept === A.hrDept) && (!A.hrTodo || !full(p)));
    const tick = b => (b ? '<span class="chip ok">✓</span>' : '<span class="chip grey">–</span>');
    const pavg = emp => { const r = A.B.results.find(x => x.emp === emp); return r && r.peerAvg != null ? `<div class="small"><b>${pT(r, r.peerAvg)}</b></div>` : ''; };
    const frac = x => (x ? `<span class="chip ${x.of && x.done >= x.of ? 'ok' : 'grey'}">${x.done}/${x.of}</span>` : '');
    h += `<div class="card scroll"><table class="tbl"><thead><tr><th>ພະນັກງານ</th><th>KPI</th><th>ປະເມີນລວມ</th><th>ດ້ານ II</th><th>ເພື່ອນ (ສະເລ່ຍ)</th><th>ລູກນ້ອງ</th><th>ປະຈຳປີ</th></tr></thead><tbody>
      ${rows.map(p => `<tr data-go="#hr/who/${esc(p.emp)}" style="cursor:pointer"><td><b style="color:var(--pri)">${esc(nm(p.emp))}</b><div class="muted small">${esc(S(p.emp).dept)}</div></td>
        <td>${yo(p) ? chip('ຟອມ KPI ລວມ', 'teal') : kchip(p.kpi)}</td><td>${yo(p) ? '' : tick(p.f1)}</td><td>${p.f2 || need2.has(p.emp) ? tick(p.f2) : ''}</td><td>${frac(p.f3)}${pavg(p.emp)}</td><td>${frac(p.f4)}</td><td>${p.f5 && p.f5.of ? frac(p.f5) : ''}</td></tr>`).join('')}</tbody></table>
      ${rows.length ? '' : '<p class="muted">ບໍ່ມີລາຍການ</p>'}</div>`;
    return h;
  }
  function hrWho(emp) {
    const e = S(emp), H = A.B.hr;
    if (!e || !H) return notFound();
    const ans = H.answers.filter(a => a.emp === emp);
    const k = kpiOf(emp);
    const rs0 = A.B.results.find(x => x.emp === emp), p3 = (H.evals || []).filter(p => p.emp === emp && p.form === 3);
    let h = `<nav class="crumb" aria-label="ເສັ້ນທາງ"><a href="#hr">ຈັດການ</a> › <a href="#hr/progress">ຄວາມຄືບໜ້າ</a> › <b>${esc(e.name)}</b></nav><a class="back" href="#hr/progress">${ic('back')} ກັບໄປ ຄວາມຄືບໜ້າ</a><h2>${esc(e.name)}</h2><p class="muted">${esc(e.pos)} · ຜູ້ປະເມີນລວມ: ${esc(nm(ownerOf(e)))}</p>
      <div class="card row between"><span>KPI: ${rs0 && rs0.yearOnly && !k ? chip('ຟອມ KPI ລວມ', 'teal') : kchip(k ? k.status : 'none')}</span><a class="btn sm" href="#kpi/${esc(emp)}">ເປີດ KPI</a></div>`;
    if (rs0 && (p3.length || rs0.n.peer)) h += `<div class="card"><div class="card-h">${ic('users')}<h3>ຄະແນນສະເລ່ຍ ເພື່ອນຮ່ວມງານປະເມີນ</h3></div>
      <div class="row" style="gap:12px;align-items:center"><b style="font-size:34px;line-height:1">${pT(rs0, rs0.peerAvg)}</b>
      <span class="muted">ຈາກ <b>${rs0.n.peer}</b> ຄົນທີ່ສົ່ງແລ້ວ (ມອບໝາຍ ${new Set(p3.map(p => p.by)).size} ຄົນ · ຂັ້ນຕ່ຳ ${rs0.peerMin})<br>${rs0.yearOnly ? 'ຄົນນີ້ໃຊ້ຟອມ KPI ລວມ — ຄະແນນເພື່ອນບວກເປັນຂໍ້ທີ 22' : rs0.peerHR != null ? 'ຄະແນນລວມໃຊ້ຄະແນນທີ່ HR ກອກ ' + rs0.peerHR + '%' : rs0.peerShort ? 'ຍັງບໍ່ຄົບຂັ້ນຕ່ຳ — ບໍ່ນັບເຂົ້າຄະແນນລວມ' : 'ຄົບຂັ້ນຕ່ຳ — ນັບເຂົ້າຄະແນນລວມ'}</span></div></div>`;
    h += `<div class="card"><h3>ຟອມທີ່ກ່ຽວຂ້ອງ</h3>${ans.length ? ans.map(a => `<div style="border-top:1px solid var(--line);padding:6px 0"><div class="row">
      <span class="grow">${FORM_NAME[a.form]} · ໂດຍ ${esc(nm(a.by))} <span class="muted small">${fdate(a.at)}</span></span>
      ${a.status === 'sub' && a.sc != null ? chip(scT(a.form, a.sc, rs0 && rs0.yearOnly), 'teal') : ''}${a.status === 'sub' ? (A.B.round.status === 'eval' ? `<button class="btn sm" data-act="reopen" data-id="${esc(a.id)}">ເປີດຄືນໃຫ້ແກ້</button>` : chip('ສົ່ງແລ້ວ', 'ok')) : chip('ເປີດຄືນແລ້ວ', 'warn')}</div>${a.pv ? `<details><summary class="tap">ເບິ່ງຄຳຕອບລາຍຂໍ້</summary>${ansDetail(a, rs0 && rs0.yearOnly)}</details>` : ''}</div>`).join('') : '<p class="muted">ຍັງບໍ່ມີຟອມສົ່ງເຂົ້າມາ</p>'}</div>`;
    const rs = A.B.results.find(x => x.emp === emp), ge = effG(A.B.config, e.group, k);
    if (rs && rs.yearOnly) h += yearPeer(rs, true);
    else if (k && k.status === 'ok' && ge.split.peer > 0 && rs && openRound()) {
      const hv = rs.peerHR != null ? rs.peerHR : '';
      h += `<div class="card"><h3>ຄະແນນເພື່ອນຮ່ວມງານ (ດ້ານ II)</h3>
        <p class="muted small">ເພື່ອນປະເມີນແລ້ວ <b>${rs.n.peer}</b> ຄົນ (ຂັ້ນຕ່ຳ ${rs.peerMin}) · ຄະແນນສະເລ່ຍ <b>${rs.peerAvg == null ? '—' : f1d(rs.peerAvg) + '%'}</b>.
        ເພື່ອນຄົບຂັ້ນຕ່ຳ ລະບົບກອກຄ່າສະເລ່ຍໃຫ້ເອງ; HR ແກ້ໄດ້. ${peerChip(rs)}</p>
        <div class="row" style="gap:8px;flex-wrap:wrap"><input id="peerv" class="in" type="number" min="0" max="100" step="0.1" inputmode="decimal" value="${peerVal(rs) == null ? '' : peerVal(rs)}" placeholder="% (0–100)" style="max-width:140px">
        ${rs.peerAvg == null || peerAuto(rs) ? '' : `<button class="btn sm" data-act="peerAvg" data-v="${rs.peerAvg}">ໃຊ້ຄ່າສະເລ່ຍ ${f1d(rs.peerAvg)}%</button>`}
        <button class="btn pri sm" data-act="peerSave" data-emp="${esc(emp)}">ບັນທຶກ</button></div>
        ${hv === '' ? '' : `<p class="muted small" style="margin-top:6px">ກອກແລ້ວ ${hv}% — ລຶບຄ່າໃນຊ່ອງແລ້ວກົດບັນທຶກ ເພື່ອກັບໄປໃຊ້ສະເລ່ຍອັດຕະໂນມັດ</p>`}</div>`;
    }
    return h;
  }
  function hrStaff() {
    const q = A.hrQ.toLowerCase();
    const list = A.B.staff.filter(s => !q || [s.code, s.name, s.dept, s.pos].join(' ').toLowerCase().includes(q));
    const noPin = A.B.staff.filter(s => s.active !== false && !s.hasPin);
    let h = `<div class="btns" style="margin-top:0"><a class="btn pri" href="#hr/staff/new">+ ເພີ່ມພະນັກງານ</a><a class="btn" href="#hr/import">ນຳເຂົ້າຈາກ Excel</a>${can('staff') ? '<a class="btn" href="#hr/heads">ຕັ້ງຫົວໜ້າ (ຫຼາຍຄົນພ້ອມກັນ)</a>' : ''}</div>`;
    if (A.pins) {
      h += `<div class="card"><div class="alert bad">ພິມ ຫຼື ບັນທຶກ PIN ເຫຼົ່ານີ້ໄວ້ດຽວນີ້ — ຈະບໍ່ສະແດງອີກ</div><div class="scroll"><table class="tbl"><thead><tr><th>ລະຫັດ</th><th>ຊື່</th><th>PIN</th></tr></thead><tbody>
        ${A.pins.map(p => `<tr><td>${esc(p.code)}</td><td>${esc(nm(p.code))}</td><td><b>${p.pin}</b></td></tr>`).join('')}</tbody></table></div>
        <div class="btns"><button class="btn" data-act="print">${ic('print')} ພິມ</button><button class="btn" data-act="pinsCsv">ດາວໂຫຼດ CSV</button><button class="btn" data-act="pinsDone">ປິດ</button></div></div>`;
    } else if (noPin.length) h += `<div class="alert">ມີ ${noPin.length} ຄົນ ຍັງບໍ່ມີ PIN — ຈະຕັ້ງ PIN ເອງ ຕອນເຂົ້າລະບົບຄັ້ງທຳອິດ (ຜູ້ມີບົດບາດ HR/ປະທານ ຕ້ອງໃຫ້ HR ຕັ້ງ PIN). <button class="link" data-act="pinsGen">ສ້າງ PIN ໃຫ້ທັງໝົດ</button></div>`;
    h += `<input class="in" id="hr-q" placeholder="ຄົ້ນຫາ ຊື່ / ລະຫັດ / ພະແນກ" value="${esc(A.hrQ)}" style="margin:12px 0">
      <div class="card">${list.map(s => `<a class="list-row" href="#hr/staff/${esc(s.code)}" style="color:inherit;text-decoration:none">
        <div class="grow"><b>${esc(s.name)}</b> ${s.active === false ? chip('ປິດໃຊ້', 'grey') : ''}${(s.roles || []).map(r => ' ' + chip(roleName(r), r === 'ADMIN' ? 'teal' : '')).join('')}
        <div class="muted small">${esc(s.code)} · ${esc(s.pos)} · ${esc(s.dept)} · ${G(s.group) ? esc(G(s.group).name) : 'ບໍ່ຖືກປະເມີນ'} · ຫົວໜ້າ: ${esc(nm(s.sup))}</div></div>
        ${s.hasPin ? '' : (s.roles || []).length ? chip('ຕ້ອງຕັ້ງ PIN', 'warn') : chip('ຍັງບໍ່ຕັ້ງ PIN', 'grey')}</a>`).join('') || '<p class="muted">ບໍ່ພົບ</p>'}</div>`;
    return h;
  }
  function staffOpts(sel, exclude, blank) {
    return `<option value="">${blank}</option>` + A.B.staff.filter(s => s.code !== exclude && s.active !== false)
      .map(s => `<option value="${esc(s.code)}" ${s.code === sel ? 'selected' : ''}>${esc(s.name)} (${esc(s.code)})</option>`).join('');
  }
  function hrStaffEdit(code) {
    const isNew = code === 'new', s = isNew ? { code: '', name: '', dept: '', div: '', pos: '', group: '', sup: '', roles: [], active: true } : S(code);
    if (!s) return notFound();
    const fld = (k, t, extra) => `<label class="f"><span>${t}</span><input class="in" name="${k}" value="${esc(s[k])}" ${extra || ''}></label>`;
    return `<a class="back" href="#hr/staff">${ic('back')} ລາຍຊື່</a><h2>${isNew ? 'ເພີ່ມພະນັກງານ' : esc(s.name)}</h2>
      <form class="card" id="sf" data-submit="staffSave">
      <div class="fgrid">${fld('code', 'ລະຫັດພະນັກງານ *', isNew ? 'required autocapitalize="characters"' : 'readonly')}${fld('name', 'ຊື່ ແລະ ນາມສະກຸນ *', 'required')}
      ${fld('pos', 'ຕຳແໜ່ງ')}${fld('dept', 'ພະແນກ')}${fld('div', 'ຝ່າຍ')}</div>
      <label class="f"><span>ກຸ່ມ KPI</span><select class="in" name="group"><option value="">— ບໍ່ຖືກປະເມີນ (ເຊັ່ນ ຜູ້ອຳນວຍການ, ປະທານ)</option>
        ${Object.entries(A.B.config.groups).map(([k, g]) => `<option value="${k}" ${s.group === k ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}</select></label>
      <label class="f"><span>ຫົວໜ້າສາຍງານ (ຜູ້ໃຫ້ຄະແນນລູກນ້ອງ)</span><select class="in" name="sup">${staffOpts(s.sup, s.code, '— ບໍ່ມີ')}</select></label>
      <div class="f"><span class="muted">ບົດບາດ ${can('roles') ? '' : '(ປ່ຽນໄດ້ສະເພາະຜູ້ມີສິດ "ກຳນົດສິດ")'}</span>${A.B.roles.map(r => `<label class="check"><input type="checkbox" name="role" value="${esc(r.code)}" ${s.roles.includes(r.code) ? 'checked' : ''} ${can('roles') ? '' : 'disabled'}> ${esc(r.name)}</label>`).join('')}
        <label class="check"><input type="checkbox" name="active" ${s.active !== false ? 'checked' : ''}> ໃຊ້ງານຢູ່</label></div>
      <button class="btn pri block">ບັນທຶກ</button></form>
      ${isNew ? '' : `<form class="card" data-submit="setPin"><h3>ຕັ້ງ PIN ໃໝ່</h3><p class="muted small">${s.hasPin ? 'ມີ PIN ແລ້ວ. ຕັ້ງໃໝ່ ຫຼື ລ້າງ ຈະອອກຈາກລະບົບທຸກເຄື່ອງຂອງຄົນນີ້.' : 'ຍັງບໍ່ມີ PIN — ຄົນນີ້ຈະຕັ້ງເອງ ຕອນເຂົ້າລະບົບຄັ້ງທຳອິດ.'}</p>
        <div class="row"><input class="in grow" id="newpin" inputmode="numeric" pattern="[0-9]{4,6}" maxlength="6" placeholder="4–6 ຕົວເລກ" required style="width:auto">
        <button class="btn">ຕັ້ງ PIN</button></div>${s.hasPin && !(s.roles || []).length ? `<button type="button" class="link" data-act="pinClear" data-code="${esc(s.code)}">ລ້າງ PIN — ໃຫ້ຄົນນີ້ຕັ້ງເອງ ຕອນເຂົ້າຄັ້ງໜ້າ</button>` : ''}</form>`}`;
  }
  const IMP_COLS = ['code', 'name', 'dept', 'div', 'pos', 'group', 'sup', 'roles'];
  function hrImport() {
    let h = `<a class="back" href="#hr/staff">${ic('back')} ລາຍຊື່</a><div class="card"><h3>ນຳເຂົ້າພະນັກງານ ຈາກ Excel</h3>
      <p class="muted small">ກັອບປີ້ແຖວຈາກ Excel ແລ້ວວາງໃສ່ລຸ່ມນີ້. ລຳດັບຖັນ:<br><b>ລະຫັດ · ຊື່ ແລະ ນາມສະກຸນ · ພະແນກ · ຝ່າຍ · ຕຳແໜ່ງ · ກຸ່ມ KPI · ລະຫັດຫົວໜ້າ · ລະຫັດບົດບາດ (${A.B.roles.map(r => esc(r.code)).join(', ')})</b><br>
      ກຸ່ມ KPI: ${Object.entries(A.B.config.groups).map(([k, g]) => esc(g.name)).join(', ')} (ຫຼື ວ່າງ). ລະຫັດທີ່ມີແລ້ວ ຈະຖືກອັບເດດ.</p>
      <textarea class="in" id="imp-text" rows="8" placeholder="E001	ນາງ ...	ບັນຊີ	..."></textarea>
      <button class="btn block" data-act="impParse" style="margin-top:8px">ກວດເບິ່ງກ່ອນ</button></div>`;
    if (A.imp) {
      h += `<div class="card"><h3>ຈະນຳເຂົ້າ ${A.imp.length} ຄົນ</h3><div class="scroll"><table class="tbl"><thead><tr><th>ລະຫັດ</th><th>ຊື່</th><th>ກຸ່ມ</th><th>ຫົວໜ້າ</th></tr></thead><tbody>
        ${A.imp.map(r => `<tr><td>${esc(r.code)}</td><td>${esc(r.name)}</td><td>${esc(G(r.group) ? G(r.group).name : r.group || '—')}</td><td>${esc(r.sup)}</td></tr>`).join('')}</tbody></table></div>
        <button class="btn pri block" data-act="impGo" style="margin-top:8px">ນຳເຂົ້າ</button></div>`;
    }
    return h;
  }
  function parseImport(text) {
    const groups = A.B.config.groups, gByName = {};
    for (const [k, g] of Object.entries(groups)) { gByName[g.name.trim()] = k; gByName[k] = k; }
    return text.split(/\r?\n/).map(l => l.split(l.includes('\t') ? '\t' : ',').map(x => x.trim())).filter(c => c.some(Boolean))
      .filter(c => c[0] !== 'ລະຫັດ').map(c => {
        // ແຖວແບບເກົ່າ 9 ຖັນ ມີ "ຜູ້ອະນຸມັດ" ຢູ່ຖັນທີ 8 (ເອົາອອກແລ້ວ) — ຂ້າມຖັນນັ້ນ ບໍ່ໃຫ້ບົດບາດອ່ານຜິດຖັນ
        if (c.length >= 9) c.splice(7, 1);
        const o = {}; IMP_COLS.forEach((k, i) => { o[k] = c[i] || ''; });
        o.group = gByName[o.group] !== undefined ? gByName[o.group] : o.group;
        return o;
      });
  }
  // ແຖບຂ້າງ "ໃຜປະເມີນໃຜ" (ໜ້າມອບໝາຍ): ຈັດຕາມຜູ້ປະເມີນ — × ລຶບຟອມ / ລຶບຄົນ, + ເພີ່ມຄົນ/ຟອມ (ໄປມອບໝາຍແບບງ່າຍ ທີ່ເລືອກຜູ້ປະເມີນໄວ້ແລ້ວ)
  function wPanel() {
    const H = A.B.hr;
    if (!H || !openRound()) return '';
    const O = A.wpOpen || (A.wpOpen = new Set()), q = (A.wpq || '').trim().toLowerCase();
    const sent = new Set((H.answers || []).filter(a => a.status === 'sub').map(a => a.emp + '|' + a.by + '|' + a.form));
    const hit = c => { const s = S(c) || { name: c }; return (s.name + ' ' + c + ' ' + (s.dept || '') + ' ' + (s.pos || '')).toLowerCase().includes(q); };
    const byR = groupBy(H.evals, p => p.by).filter(([by, L]) => !q || hit(by) || L.some(p => hit(p.emp))).sort((a, b) => nm(a[0]).localeCompare(nm(b[0])));
    const noOv = H.assign.filter(x => !x.f[1].length).map(x => x.emp);
    const d = (p, by) => `data-emp="${esc(p)}" data-by="${esc(by)}"`;
    let h = `<div class="card-h">${ic('users')}<h3>ຜູ້ປະເມີນ</h3>${chip(byR.length + ' ຄົນ', 'teal')}</div>
      <input class="in" id="wp-q" placeholder="ຄົ້ນຫາ ຜູ້ປະເມີນ / ຜູ້ຖືກປະເມີນ" value="${esc(A.wpq || '')}" style="margin:0 0 8px">`;
    if (noOv.length) h += `<details class="alert small"><summary>ຍັງບໍ່ມີຜູ້ປະເມີນລວມ: <b>${noOv.length}</b> ຄົນ</summary>${noOv.map(nm).map(esc).join(', ')}</details>`;
    const dup = groupBy(H.evals.filter(p => p.form === 5), p => p.emp).filter(([, L]) => L.length > 1);
    if (dup.length) h += `<div class="alert bad small"><b>ຟອມ KPI ລວມ ມີຜູ້ປະເມີນໄດ້ 1 ຄົນ — ໃຫ້ລຶບຄົນເກີນອອກ (${dup.length}):</b>${dup.map(([emp, L]) => `<div style="margin-top:6px">${esc(nm(emp))}: ${L.map(p => `<span class="fchip">${sent.has(emp + '|' + p.by + '|5') ? '✅ ' : ''}${esc(nm(p.by))}<button class="xbtn" data-act="evalDel" ${d(emp, p.by)} data-form="5" data-fid="${esc(p.fid)}" aria-label="ລຶບ ${esc(nm(p.by))}">×</button></span>`).join(' ')}</div>`).join('')}</div>`;
    h += '<div class="wp-list">' + (byR.map(([by, L]) => {
      const r = S(by) || { name: by }, E = groupBy(L, p => p.emp);
      return `<details class="wp-r" data-by="${esc(by)}" ${q || O.has(by) ? 'open' : ''}><summary><b>${esc(r.name)}</b> <span class="muted small">${esc(r.pos || '')}</span> ${chip(E.length + ' ຄົນ · ' + L.length + ' ຟອມ', 'grey')}</summary>
        ${E.map(([emp, M]) => `<div class="wp-e"><div class="row" style="gap:6px"><b class="grow">${esc(nm(emp))}</b>
            <button class="link" data-act="wpAdd" ${d(emp, by)}>+ ຟອມ</button><button class="link wp-del" data-act="evalDelEmp" ${d(emp, by)}>ລຶບຄົນນີ້</button></div>
          <div class="wp-f">${M.map(p => `<span class="fchip">${sent.has(emp + '|' + by + '|' + p.form) ? '✅ ' : ''}${esc(pairFile(emp, p.fid))}<button class="xbtn" data-act="evalDel" ${d(emp, by)} data-form="${p.form}" data-fid="${esc(p.fid)}" aria-label="ລຶບຟອມ ${esc(pairFile(emp, p.fid))}">×</button></span>`).join('')}</div></div>`).join('')}
        <button class="btn sm block" style="margin-top:6px" data-act="wpAdd" data-by="${esc(by)}">+ ເພີ່ມຄົນ / ຟອມ ໃຫ້ ${esc(r.name)}</button></details>`;
    }).join('') || '<p class="muted">ຍັງບໍ່ມີການມອບໝາຍ</p>') + '</div>';
    return h + `<a class="btn block" style="margin-top:10px" href="#hr/work/easy">+ ຜູ້ປະເມີນໃໝ່</a>`;
  }
  // HR: ເພື່ອນຮ່ວມງານປະເມີນ — ໃຜປະເມີນໃຜ, ຄະແນນຂອງແຕ່ລະຄົນ (ກົດເບິ່ງຟອມລາຍຂໍ້), ແລະຄະແນນສະເລ່ຍຂອງຜູ້ຖືກປະເມີນ
  // ລາຍຂໍ້ທີ່ຜູ້ປະເມີນໃຫ້ (ຟອມ 2–4) — HR; ຜູ້ຖືກປະເມີນ ໄດ້ສະເພາະຟອມເພື່ອນ ເປັນຄ່າສະເລ່ຍ (ບໍ່ມີຊື່/ຄຳເຫັນ)
  // y = ຜູ້ຖືກປະເມີນໃຊ້ຟອມ KPI ລວມ: ຟອມເພື່ອນ ແຕ່ລະຂໍ້ເປັນຄະແນນ /5 ແລະ ຄະແນນຕາມນ້ຳໜັກ (ບວກກັນ = ຄະແນນສະເລ່ຍ)
  function ansDetail(a, y) {
    const pv = a && a.pv, F = pv && A.B.config.forms.find(f => f.id === a.fid);
    if (!pv || !F) return '';
    if (y && F.kind === 'peer') {
      const w = i => Number((pv.w || [])[i]) || 0, W = F.items.reduce((s, _, i) => s + w(i), 0);
      return `<table class="tbl" style="margin:6px 0"><thead><tr><th>ຫົວຂໍ້</th><th class="n">ນ້ຳໜັກ</th><th class="n">ຄະແນນ<br>(ເຕັມ 5)</th><th class="n">ຄະແນນ<br>ຕາມນ້ຳໜັກ</th></tr></thead><tbody>${F.items.map((it, i) => `<tr><td>${i + 1}. ${esc(it.t)}${cmLine(pv.cm, 'v.' + i)}</td><td class="n">${w(i)}%</td><td class="n">${pv.v[i] == null ? '—' : p5(pv.v[i])}</td><td class="n"><b>${pv.v[i] == null || !W ? '—' : (pv.v[i] * w(i) / W / 20 + 1e-9).toFixed(3)}</b></td></tr>`).join('')}
        <tr><td><b>ຄະແນນສະເລ່ຍ (ຕາມນ້ຳໜັກ)</b></td><td class="n"><b>${W}%</b></td><td></td><td class="n"><b>${a.sc == null ? '—' : p5(a.sc)}</b></td></tr></tbody></table>${pv.note ? `<p class="small"><b>ໝາຍເຫດ:</b> ${esc(pv.note)}</p>` : ''}`;
    }
    return `<table class="tbl" style="margin:6px 0"><thead><tr><th>ຫົວຂໍ້</th>${F.kind === 'year' ? '' : '<th class="n">ນ້ຳໜັກ</th>'}<th class="n">${a.n ? 'ຄະແນນສະເລ່ຍ' : 'ຄະແນນ'}</th></tr></thead><tbody>${F.items.map((it, i) => `<tr><td>${i + 1}. ${esc(it.t)}${cmLine(pv.cm, 'v.' + i)}</td>${F.kind === 'year' ? `<td class="n"><b>${pv.v[i]}</b></td>` : `<td class="n">${pv.w && pv.w[i] != null ? pv.w[i] + '%' : ''}</td><td class="n"><b>${pv.v[i] == null ? '—' : pv.v[i] + '%'}</b></td>`}</tr>`).join('')}</tbody></table>${pv.note ? `<p class="small"><b>ໝາຍເຫດ:</b> ${esc(pv.note)}</p>` : ''}`;
  }
  function peerCard(R) {
    const H = A.B.hr, pairs = (H.evals || []).filter(p => p.form === 3), min = A.B.config.peerNeed || 5;
    const by = groupBy(pairs, p => p.emp), rOf = new Map(R.map(r => [r.emp, r]));
    const rows = by.filter(([emp]) => rOf.has(emp)).map(([emp, L]) => ({ r: rOf.get(emp), L })).sort((a, b) => (b.r.peerAvg == null ? -1 : b.r.peerAvg) - (a.r.peerAvg == null ? -1 : a.r.peerAvg));
    const fname = fid => (A.B.config.forms.find(f => f.id === fid) || {}).name || '';
    const detail = (a, r) => ansDetail(a, r.yearOnly);
    return `<div class="card"><div class="card-h">${ic('users')}<h3>ເພື່ອນຮ່ວມງານປະເມີນ — ໃຜປະເມີນໃຜ</h3></div>
      <p class="muted small">ກົດຊື່ຜູ້ຖືກປະເມີນເພື່ອເບິ່ງວ່າໃຜປະເມີນ ແລະຄະແນນຂອງແຕ່ລະຄົນ; ກົດຊື່ຜູ້ປະເມີນເພື່ອເບິ່ງຟອມລາຍຂໍ້. ຕ່ຳກວ່າ ${min} ຄົນ = ບໍ່ນັບເຂົ້າຄະແນນລວມ. ຜູ້ຖືກປະເມີນບໍ່ເຫັນຊື່ຜູ້ປະເມີນ — ມີແຕ່ HR.</p>
      ${rows.map(({ r, L }) => `<details class="wp-r"><summary class="tap"><b>${esc(r.name)}</b> <span class="muted small">${esc(r.dept)}</span> ${chip((r.n && r.n.peer || 0) + ' / ' + new Set(L.map(p => p.by)).size + ' ຄົນ', r.peerShort ? 'warn' : 'ok')} <b>${pT(r, r.peerAvg)}</b>${r.peerHR != null ? ' <span class="muted small">(HR ກອກ ' + pT(r, r.peerHR) + ')</span>' : ''}</summary>
        ${L.map(p => { const a = (H.answers || []).find(q => q.status === 'sub' && q.form === 3 && q.emp === r.emp && q.by === p.by && q.fid === p.fid);
          return `<details class="wp-e"><summary class="row tap" style="gap:6px"><span class="grow">${esc(nm(p.by))} <span class="muted small">${esc((S(p.by) || {}).dept || '')}${fname(p.fid) ? ' · ' + esc(fname(p.fid)) : ''}</span></span>${a ? chip(pT(r, a.sc), 'teal') : chip('ຍັງບໍ່ສົ່ງ', 'grey')}</summary>${detail(a, r)}</details>`; }).join('')}
        <a class="small" href="#hr/who/${esc(r.emp)}">ເປີດໜ້າຂອງຄົນນີ້</a></details>`).join('') || '<p class="muted">ຍັງບໍ່ມີການມອບໝາຍເພື່ອນຮ່ວມງານປະເມີນ</p>'}</div>`;
  }
  // HR: ກອກຄະແນນເພື່ອນຮ່ວມງານ ທຸກຄົນໃນບ່ອນດຽວ — ຢູ່ເທິງສຸດຂອງ ຜົນ (ຄົນທີ່ມີ KPI ທີ່ມີຂໍ້ເພື່ອນ ຫຼື ມີຟອມປະຈຳປີ)
  function peerRows(R) {
    if (!can('progress') || !openRound()) return [];   // server ບັນທຶກໃສ່ຮອບທີ່ເປີດຢູ່ເທົ່ານັ້ນ
    return R.filter(r => r.yearOnly || r.year.length || ((kpiOf(r.emp) || {}).status === 'ok' && gOfR(r).split.peer > 0)).sort((a, b) => (peerVal(a) != null) - (peerVal(b) != null) || nm(a.emp).localeCompare(nm(b.emp)));
  }
  // ຄ່າເທົ່າກັບສະເລ່ຍ (ຄົບຂັ້ນຕ່ຳ) = ບໍ່ລັອກເປັນຄ່າຂອງ HR → ຍັງປ່ຽນຕາມຜູ້ປະເມີນຄົນຕໍ່ໄປ
  async function savePeer(emp, raw) {
    const x = A.B.results.find(q => q.emp === emp), auto = x && !x.peerShort && x.peerAvg != null && (raw === '' || Number(raw) === x.peerAvg);
    const r = await call('peerSet', { emp, v: auto ? '' : raw }, { noRender: true });
    if (r.ok) { if (A.pvd) delete A.pvd[emp]; toast(auto ? 'ໃຊ້ຄ່າສະເລ່ຍອັດຕະໂນມັດ' : 'ບັນທຶກແລ້ວ', 'ok'); }
    render();
  }
  // ເລກທີ່ພິມແລ້ວແຕ່ຍັງບໍ່ບັນທຶກ (A.pvd) ຢູ່ຕໍ່ ເມື່ອຄົ້ນຫາ/ກອງ ຫຼື ບັນທຶກແຖວອື່ນ
  function peerEditCard(R) {
    const L = peerRows(R), D = A.pvd || (A.pvd = {});
    if (!L.length) return '';
    const done = L.filter(r => peerVal(r) != null).length, f = A.pvf || '', q = (A.pvq || '').trim().toLowerCase(), min = A.B.config.peerNeed || 5;
    const X = L.filter(r => (!f || (peerVal(r) != null) === (f === 'done')) && (r.name + ' ' + r.emp + ' ' + (r.dept || '')).toLowerCase().includes(q));
    const fb = (k, t, n) => `<button class="chip-btn${f === k ? ' on' : ''}" data-act="peerFilter" data-v="${k}" aria-pressed="${f === k}">${t} ${n}</button>`;
    const row = r => {
      const e = esc(r.emp), sv = peerVal(r) == null ? '' : String(peerVal(r)), v = D[r.emp] == null ? sv : D[r.emp], n = (r.n && r.n.peer) || 0;
      return `<form class="pv-row" data-submit="peerRow" data-emp="${e}" novalidate>
        <div class="pv-n"><b>${esc(r.name)}</b><span class="muted small">${esc(r.dept || '')}</span>${r.yearOnly ? chip('ຟອມ KPI ລວມ', 'teal') : ''}</div>
        <div class="pv-s"><span class="small">ເພື່ອນ <b>${n}</b> / ${min} ຄົນ${r.peerAvg == null ? '' : ` · ສະເລ່ຍ <b>${f1d(r.peerAvg)}%</b>${r.yearOnly ? ` = <b>${p5(r.peerAvg)}/5</b>` : ''}`}</span>${peerAuto(r) ? chip('ອັດຕະໂນມັດ', 'teal') : r.peerHR != null ? chip('HR ກອກແລ້ວ', 'ok') : ''}${r.peerAvg == null || peerAuto(r) ? '' : `<button type="button" class="link small" data-act="peerFill" data-emp="${e}" data-v="${r.peerAvg}">ໃຊ້ຄ່າສະເລ່ຍ</button>`}</div>
        <div class="pv-i"><input id="pv-${e}" class="in" type="number" min="0" max="100" step="0.1" inputmode="decimal" value="${esc(v)}" data-sv="${sv}" aria-label="ຄະແນນເພື່ອນ % ຂອງ ${esc(r.name)}" placeholder="0–100"><span aria-hidden="true">%</span><button class="btn sm${v !== sv ? ' pri' : ''}">ບັນທຶກ</button></div></form>`;
    };
    return `<div class="card"><div class="card-h">${ic('users')}<h3>ຄະແນນເພື່ອນຮ່ວມງານ</h3><b>${done} / ${L.length} ຄົນ</b></div>
      <div class="bar" aria-hidden="true"><i style="width:${done / L.length * 100}%"></i></div>
      <p class="muted small">ເພື່ອນປະເມີນຄົບ ${min} ຄົນ ລະບົບກອກຄ່າສະເລ່ຍໃຫ້ເອງ. ຄົນທີ່ຍັງບໍ່ຄົບ ຫຼື ຢາກແກ້: ໃສ່ເລກ 0–100 ແລ້ວກົດ ບັນທຶກ.</p>
      <div class="pv-f"><input class="in" id="pv-q" type="search" placeholder="ຄົ້ນຫາ ຊື່ / ລະຫັດ / ພະແນກ" aria-label="ຄົ້ນຫາພະນັກງານ" value="${esc(A.pvq || '')}">
        <div class="chips-row">${fb('', 'ທັງໝົດ', L.length)}${fb('todo', 'ຍັງບໍ່ມີ', L.length - done)}${fb('done', 'ມີແລ້ວ', done)}</div></div>
      ${X.map(row).join('') || '<p class="muted">ບໍ່ພົບພະນັກງານ</p>'}</div>`;
  }
  // ຄົນທີ່ບໍ່ຂຶ້ນໃຫ້ກອກຄະແນນເພື່ອນ ພ້ອມເຫດຜົນ — ຄົນທີ່ຕ້ອງອັບໂຫລດ KPI ຂຶ້ນກ່ອນ
  function peerNo(R) {
    if (!can('progress') || !openRound()) return [];
    const on = new Set(peerRows(R).map(r => r.emp));
    return R.filter(r => !on.has(r.emp)).sort((a, b) => nm(a.emp).localeCompare(nm(b.emp)));
  }
  function peerMissing(R) {
    const L = peerNo(R);
    const noKpi = L.filter(r => (kpiOf(r.emp) || {}).status !== 'ok'), noPeer = L.filter(r => (kpiOf(r.emp) || {}).status === 'ok');
    if (!L.length) return `<div class="card"><p class="muted">${openRound() ? 'ບໍ່ມີ — ໃສ່ຄະແນນເພື່ອນໄດ້ທຸກຄົນ' : NO_OPEN}</p></div>`;
    const sec = (t, X, c) => (X.length ? `<h4 style="margin:14px 0 4px">${t} ${chip(X.length + ' ຄົນ', c)}</h4>${X.map(r => `<div class="list-row"><div class="grow"><b>${esc(r.name)}</b><div class="muted small">${esc(r.dept || '')}</div></div></div>`).join('')}` : '');
    return `<div class="card"><div class="card-h">${ic('list')}<h3>ຍັງໃສ່ບໍ່ໄດ້ (${L.length} ຄົນ)</h3></div>
      ${noKpi.length && can('kpiReview') ? `<a class="btn pri block" href="#hr/work/kpi">${ic('file')} ໄປອັບໂຫລດ KPI</a>` : ''}
      ${sec('ຍັງບໍ່ໄດ້ອັບໂຫລດ KPI — ອັບໂຫລດກ່ອນ ຈຶ່ງໃສ່ໄດ້', noKpi, 'warn')}
      ${sec('ໄຟລ໌ KPI ບໍ່ມີຂໍ້ເພື່ອນຮ່ວມງານ — ບໍ່ຕ້ອງໃສ່', noPeer, 'grey')}</div>`;
  }
  const NO_OPEN = 'ຮອບນີ້ບໍ່ໄດ້ເປີດຢູ່ — ຖ້າຕ້ອງແກ້ຄະແນນເພື່ອນ ໃຫ້ເປີດປະເມີນຄືນກ່ອນ (ຮອບປະເມີນ)';
  const hrPeerv = () => peerEditCard(A.B.results) || `<div class="card"><p class="muted">${openRound() ? 'ບໍ່ມີໃຜທີ່ຕ້ອງໃສ່ຄະແນນເພື່ອນ — ຕ້ອງມີ KPI ຫຼື ຟອມ KPI ລວມ' : NO_OPEN}</p></div>`;
  function hrResults() {
    const R = A.B.results.filter(r => !A.hrDept || r.dept === A.hrDept).slice().sort((a, b) => (b.total == null ? -1 : b.total) - (a.total == null ? -1 : a.total));
    const dist = ['A', 'B', 'C', 'D', 'E'].map(g => [g, R.filter(r => r.grade === g).length]);
    const st = A.B.round ? A.B.round.status : '';
    let h = st === 'setup' || st === 'eval' ? `<div class="alert info">ຜົນນີ້ ຄິດໄລ່ສົດ ຈາກຟອມທີ່ສົ່ງແລ້ວ — ຍັງບໍ່ແມ່ນຜົນສຸດທ້າຍ. ພະນັກງານເຫັນຄະແນນຊົ່ວຄາວຂອງຕົນເອງເທົ່ານັ້ນ; ຫົວໜ້າເຫັນຜົນລູກນ້ອງ ຫຼັງປະກາດ.</div>` :
      st === 'closed' ? `<div class="alert">ປິດຮອບແລ້ວ ແຕ່ຍັງບໍ່ໄດ້ປະກາດ — ພະນັກງານເຫັນແຕ່ຄະແນນຊົ່ວຄາວຂອງຕົນເອງ, ຫົວໜ້າຍັງບໍ່ເຫັນຜົນລູກນ້ອງ. <a href="#hr/round">ປະກາດຜົນ</a></div>` : '';
    const max = Math.max(1, ...dist.map(d => d[1])), top = dist.reduce((a, b) => (b[1] > a[1] ? b : a))[0];
    h += `<div class="card"><div class="card-h">${ic('chart')}<h3>ຈຳນວນຄົນ ຕາມລະດັບ</h3><span class="muted small">ບໍ່ຄົບ: ${R.filter(r => !isDone(r)).length} ຄົນ${R.some(r => r.yearOnly) ? ' · ຟອມ KPI ລວມ (ບໍ່ມີລະດັບ A–E): ' + R.filter(r => r.yearOnly).length + ' ຄົນ' : ''}</span></div>
      <div class="vbars" role="img" aria-label="${dist.map(([g, n]) => g + ' ' + n + ' ຄົນ').join(', ')}">${dist.map(([g, n]) => `<div class="col"><div class="track">${n ? `<div class="fill${g === top ? ' hi' : ''}" style="height:${n / max * 100}%">${n} ຄົນ</div>` : ''}</div>
        <span class="lbl">ລະດັບ ${g}</span></div>`).join('')}</div></div>`;
    h += deptFilter().replace(/<label class="check">.*<\/label>/, '');
    h += `<button class="btn block" data-act="resCsv">${ic('down')} ດາວໂຫຼດ Excel (CSV)</button><div class="card" style="margin-top:12px">${R.map(resRow).join('') || '<p class="muted">ບໍ່ມີ</p>'}</div>`;
    const Y = R.filter(r => !r.yearOnly && (r.year || []).length);   // yearOnly ຢູ່ໃນລາຍຊື່ຂ້າງເທິງແລ້ວ
    if (Y.length) h += `<div class="card"><div class="card-h">${ic('file')}<h3>ຜົນປະເມີນປະຈຳປີ (1–5)</h3>${chip(Y.length + ' ຄົນ', 'teal')}</div>${Y.map(r => `<a class="list-row" href="#res/${esc(r.emp)}" style="color:inherit;text-decoration:none"><div class="grow"><b>${esc(r.name)}</b><div class="muted">${esc(r.dept)}</div></div><b>${r.year.map(y => scT(5, y.sc)).join('<br>')}</b></a>`).join('')}</div>`;
    return h;
  }
  // ---------- ສະຫຼຸບຕາມຝ່າຍ: ທຸກຝ່າຍໃນໜ້າດຽວ — ຄະແນນສະເລ່ຍ, ລະດັບ A–E, ຄວາມຄົບ, ແຍກພະແນກ ----------
  const GR = ['A', 'B', 'C', 'D', 'E'];
  const isDone = r => !!r.grade || (r.yearOnly && r.year.length > 0);   // ຟອມປະຈຳປີ ສົ່ງແລ້ວ = ຄົບ, ແຕ່ບໍ່ມີ % ຈຶ່ງບໍ່ນັບໃນສະເລ່ຍ/ລະດັບ
  const sumOf = L => { const d = L.filter(r => r.grade); return { n: L.length, done: L.filter(isDone).length, avg: d.length ? d.reduce((a, r) => a + r.total, 0) / d.length : null, dist: GR.map(g => d.filter(r => r.grade === g).length) }; };
  const groupBy = (L, key) => { const o = {}; for (const r of L) { const k = key(r) || 'ບໍ່ລະບຸ'; (o[k] = o[k] || []).push(r); } return Object.entries(o).sort((a, b) => a[0].localeCompare(b[0])); };
  const divOf = r => (S(r.emp) || {}).div;
  const avgTxt = x => (x.avg == null ? '—' : f1d(x.avg) + '%');
  const gbar = dist => (dist.some(Boolean) ? '<div class="gbar" role="img" aria-label="' + GR.map((g, i) => g + ' ' + dist[i] + ' ຄົນ').join(', ') + '">'
    + GR.map((g, i) => (dist[i] ? '<span class="g' + (5 - i) + '" style="flex:' + dist[i] + '">' + g + ' · ' + dist[i] + '</span>' : '')).join('') + '</div>'
    : '<div class="gbar"><span class="none">ຍັງບໍ່ມີຜົນທີ່ຄົບ</span></div>');
  const gsm = x => (x.avg == null ? '<span class="grade sm none">—</span>' : '<span class="grade sm ' + grade(x.avg) + '">' + grade(x.avg) + '</span>');
  function hrSum() {
    const r = A.B.round;
    if (!r) return '<div class="card"><p>ຍັງບໍ່ມີຮອບປະເມີນ</p></div>';
    const D = groupBy(A.B.results, divOf), all = sumOf(A.B.results);
    let h = r.status === 'published' ? '' : '<div class="alert info no-print">ສະຫຼຸບນີ້ ຄິດຈາກຟອມທີ່ສົ່ງແລ້ວ — ' + (r.status === 'closed' ? 'ຍັງບໍ່ໄດ້ປະກາດຜົນ' : 'ຍັງບໍ່ແມ່ນຜົນສຸດທ້າຍ') + '.</div>';
    h += '<div class="row no-print" style="justify-content:flex-end;margin-bottom:10px"><button class="btn" data-act="sumCsv">' + ic('down') + ' ດາວໂຫຼດ CSV</button><button class="btn pri" data-act="print">' + ic('print') + ' ພິມ / PDF</button></div>'
      + '<h2>ສະຫຼຸບຜົນປະເມີນ ຕາມຝ່າຍ — ' + esc(r.name) + '</h2><p class="muted small">' + esc(A.B.config.orgName || '') + '</p><div class="stats">'
      + stat('ຝ່າຍ', 'list', D.length, 'ທັງໝົດ', 1)
      + stat('ພະນັກງານ', 'users', all.n, 'ທີ່ຖືກປະເມີນ', 1)
      + stat('ປະເມີນຄົບ', 'check', all.done + '<small> / ' + all.n + '</small>', all.n - all.done ? 'ຍັງບໍ່ຄົບ ' + (all.n - all.done) + ' ຄົນ' : 'ຄົບທຸກຄົນ', all.n ? all.done / all.n : 0)
      + stat('ຄະແນນສະເລ່ຍ', 'chart', avgTxt(all), all.avg == null ? '' : 'ລະດັບ ' + grade(all.avg), all.avg == null ? 0 : all.avg / 100) + '</div>'
      + '<div class="card"><h3>ລະດັບ A–E ທັງບໍລິສັດ</h3>' + gbar(all.dist) + '</div>';
    h += '<div class="card"><h3>ປຽບທຽບແຕ່ລະຝ່າຍ</h3><div class="scroll"><table class="tbl sumtbl"><thead><tr><th>ຝ່າຍ</th><th>ຄົນ</th><th>ຄົບ</th><th>ສະເລ່ຍ</th><th>ລະດັບ</th>' + GR.map(g => '<th>' + g + '</th>').join('') + '</tr></thead><tbody>'
      + D.map(([d, L]) => { const x = sumOf(L); return '<tr><td><b>' + esc(d) + '</b></td><td>' + x.n + '</td><td>' + x.done + '</td><td>' + avgTxt(x) + '</td><td>' + gsm(x) + '</td>' + x.dist.map(n => '<td>' + (n || '') + '</td>').join('') + '</tr>'; }).join('')
      + '</tbody></table></div></div>';
    for (const [d, L] of D) {
      const x = sumOf(L);
      h += '<div class="card div-card"><div class="card-h">' + gsm(x) + '<h3>' + esc(d) + '</h3>' + chip(x.n + ' ຄົນ', 'teal') + '</div>'
        + '<p class="small" style="margin:0 0 8px">ຄະແນນສະເລ່ຍ <b>' + avgTxt(x) + '</b> · ປະເມີນຄົບ <b>' + x.done + '/' + x.n + '</b> ຄົນ</p>' + gbar(x.dist)
        + '<div class="scroll"><table class="tbl" style="margin-top:10px"><thead><tr><th>ພະແນກ</th><th>ຄົນ</th><th>ຄົບ</th><th>ສະເລ່ຍ</th><th>ລະດັບ</th></tr></thead><tbody>'
        + groupBy(L, q => q.dept).map(([p, M]) => { const y = sumOf(M); return '<tr><td>' + esc(p) + '</td><td>' + y.n + '</td><td>' + y.done + '</td><td>' + avgTxt(y) + '</td><td>' + (y.avg == null ? '—' : grade(y.avg)) + '</td></tr>'; }).join('')
        + '</tbody></table></div></div>';
    }
    return h + '<p class="muted small">ສະເລ່ຍ ແລະ ລະດັບ ນັບສະເພາະຄົນທີ່ມີລະດັບ A–E ແລ້ວ. ຄົນທີ່ໃຊ້ຟອມ KPI ລວມ (1–5) ນັບເປັນຄົບເມື່ອສົ່ງຟອມ ແຕ່ບໍ່ຢູ່ໃນສະເລ່ຍ. ຝ່າຍ ແລະ ພະແນກ ຕາມຂໍ້ມູນພະນັກງານ (HR › ພະນັກງານ).</p>';
  }
  function hrRound() {
    const r = A.B.round, open = A.B.rounds.find(x => x.status === 'setup' || x.status === 'eval');
    const MOVES = {
      setup: [['eval', 'ເປີດໃຫ້ປະເມີນ', 'pri', 'ຜູ້ປະເມີນທີ່ມອບໝາຍແລ້ວ ຈະເລີ່ມກອກຟອມໄດ້. HR ຍັງອັບໂຫລດ KPI ແລະ ມອບໝາຍຕໍ່ໄດ້.']],
      eval: [['closed', 'ປິດຮອບ ແລະ ຄິດໄລ່ຜົນ', 'pri', 'ຟອມທີ່ຍັງບໍ່ສົ່ງ ຈະບໍ່ຖືກນັບ.'], ['setup', 'ກັບໄປໄລຍະກະກຽມ', '', '']],
      closed: [['published', 'ປະກາດຜົນ ໃຫ້ພະນັກງານເຫັນ', 'ok', 'ພະນັກງານ ແລະ ຫົວໜ້າ ຈະເຫັນຜົນຂອງຕົນ.'], ['eval', 'ເປີດປະເມີນຄືນ', '', '']],
      published: [['closed', 'ຖອນການປະກາດ', '', '']]
    };
    let h = '';
    if (r) h += `<div class="card"><div class="row between"><h2>${esc(r.name)}</h2>${chip(ROUND_ST[r.status])}</div>
      ${(MOVES[r.status] || []).map(([s, t, c, d]) => `<button class="btn ${c} block" style="margin-top:10px" data-act="roundMove" data-id="${esc(r.id)}" data-s="${s}" data-t="${esc(t)}">${t}</button>${d ? `<p class="muted small">${d}</p>` : ''}`).join('')}</div>`;
    if (open && can('peers') && can('config')) h += `<details class="card"><summary><b>ເລີ່ມຮອບນີ້ໃໝ່ (ລຶບຂໍ້ມູນຮອບນີ້)</b></summary>
      <div class="alert bad" style="margin-top:8px">ລຶບ <b>ການມອບໝາຍທັງໝົດ</b>, <b>ຟອມທີ່ກອກ/ສົ່ງແລ້ວ</b> ແລະ <b>KPI ລາຍຄົນທີ່ອັບໂຫລດ</b> ຂອງຮອບ "${esc(open.name)}" — ກູ້ຄືນບໍ່ໄດ້. ພະນັກງານ ແລະ ສິດ ບໍ່ຖືກລຶບ.</div>
      <label class="check"><input type="checkbox" id="rr-forms" checked> ຄັງຟອມ ກັບເປັນຟອມ KPI 2026 ມາດຕະຖານ (ຟອມຫົວໜ້າ/ເພື່ອນ/ທີມ ຂອງແຕ່ລະກຸ່ມ)</label>
      <label class="f"><span>ພິມຊື່ຮອບ "${esc(open.name)}" ເພື່ອຢືນຢັນ</span><input class="in" id="rr-name" autocomplete="off"></label>
      <button class="btn bad block" data-act="roundReset">ລຶບ ແລະ ເລີ່ມໃໝ່</button></details>`;
    if (!open) h += `<form class="card" data-submit="roundCreate"><h3>ສ້າງຮອບປະເມີນໃໝ່</h3>
      <label class="f"><span>ຊື່ຮອບ</span><input class="in" id="rn" required placeholder="ເຊັ່ນ ປີ ${new Date().getFullYear() + 1}"></label>
      <label class="check"><input type="checkbox" id="rcopy" checked> ສຳເນົາ KPI ຈາກຮອບກ່ອນ ເປັນຮ່າງ</label><button class="btn pri block">ສ້າງຮອບ</button></form>`;
    if (A.B.rounds.length > 1) h += `<div class="card"><h3>ທຸກຮອບ</h3>${A.B.rounds.slice().reverse().map(x =>
      `<div class="list-row" data-act="roundSel" data-id="${esc(x.id)}"><span class="grow">${esc(x.name)}</span>${chip(ROUND_ST[x.status])}${r && x.id === r.id ? ' ' + chip('ກຳລັງເບິ່ງ', 'ok') : ''}</div>`).join('')}</div>`;
    return h;
  }
  // ໂຟເດີ KPI 2026: ໄຟລ໌ KPI ຫຼັກ (ປະເມີນລວມ) ກ່ອນ ແລ້ວຟອມຂອງໂຟເດີນັ້ນ; ຟອມທີ່ບໍ່ຢູ່ໂຟເດີໃດ (HR ເພີ່ມເອງ) ຢູ່ "ຟອມອື່ນໆ"
  function foldersOf(C) {
    const out = [], used = new Set();
    for (const [k, g] of Object.entries(C.groups)) {
      if (!g.folder) continue;
      const ids = ['overall:' + k].concat(C.forms.filter(f => f.folder === g.folder).map(f => f.id));
      ids.forEach(i => used.add(i)); out.push({ name: g.folder, ids });
    }
    const yr = C.forms.find(f => f.kind === 'year');   // ໃຊ້ໄດ້ທຸກກຸ່ມ → ຢູ່ເທິງສຸດ
    if (yr) { used.add(yr.id); out.unshift({ name: yr.folder, ids: [yr.id] }); }
    const extra = C.forms.filter(f => !used.has(f.id)).map(f => f.id);
    if (extra.length) out.push({ name: 'ຟອມອື່ນໆ', ids: extra });
    return out;
  }
  // ---------- ມອບໝາຍແບບງ່າຍ: ຜູ້ປະເມີນ → ຜູ້ຖືກປະເມີນ → ຟອມ (ໂຟເດີ KPI 2026) ----------
  // ແຖບ "ເລືອກແລ້ວ": ຄົນທີ່ຕິກ ຂຶ້ນມາຢູ່ເທິງລາຍຊື່ທັນທີ ບໍ່ຕ້ອງເລື່ອນຫາ; ກົດ × ເພື່ອເອົາອອກ
  const selBar = (list, w) => (list.length ? '<div class="selbar"><span class="muted small">ເລືອກແລ້ວ ' + list.length + ':</span>'
    + list.map(c => '<button type="button" class="chip-btn on" data-act="selDrop" data-w="' + w + '" data-c="' + esc(c) + '" aria-label="ເອົາ ' + esc(nm(c)) + ' ອອກ">' + esc(nm(c)) + ' ×</button>').join('') + '</div>' : '');
  function hrEasy() {
    const C = A.B.config;
    const W = A.work && A.work.mode === 'easy' ? A.work : (A.work = { mode: 'easy', emps: [], fids: [], raters: [], q1: '', q3: '', remove: false });
    let h = `<a class="back" href="#hr/work">${ic('back')} ມອບໝາຍ</a><h2>ມອບໝາຍແບບງ່າຍ</h2>`;
    if (!openRound()) return h + `<div class="card"><p>ມອບໝາຍໄດ້ເມື່ອມີຮອບທີ່ເປີດຢູ່ (HR › ຮອບປະເມີນ).</p></div>`;
    const all = A.B.staff.filter(s => s.active !== false).slice().sort((x, y) => x.name.localeCompare(y.name));
    const match = (s, q) => !q || (s.name + ' ' + s.code + ' ' + (s.dept || '') + ' ' + (s.pos || '')).toLowerCase().includes(q.trim().toLowerCase());
    const step = (n, t, cnt, clr) => `<div class="card-h"><span class="snum">${n}</span><h3>${t}</h3>${chip(cnt + ' ຄົນ/ອັນ', cnt ? 'teal' : 'grey')}${cnt ? `<button class="link" data-act="easyClear" data-w="${clr}">ລ້າງ</button>` : ''}</div>`;
    const person = (cls, sel, s) => `<label class="check" style="border-bottom:1px solid var(--line)"><input type="checkbox" class="${cls}" value="${esc(s.code)}" ${sel.includes(s.code) ? 'checked' : ''}>
      <span class="grow">${esc(s.name)} <span class="muted small">${esc(s.dept || '')} · ${esc(s.pos || '')}</span></span>${!G(s.group) ? chip('ບໍ່ຖືກປະເມີນ', 'grey') : cls === 'e-emp' ? chip('ກຸ່ມ ' + G(s.group).name, 'teal') : ''}</label>`;
    // 1) ຜູ້ປະເມີນ
    h += `<div class="card">${step(1, 'ຜູ້ປະເມີນ (ໃຜເປັນຄົນປະເມີນ)', W.raters.length, 'raters')}
      ${selBar(W.raters, 'raters')}<input class="in" id="e-q3" placeholder="ຄົ້ນຫາຊື່ / ພະແນກ / ຕຳແໜ່ງ" value="${esc(W.q3)}" style="margin:0 0 8px">
      <div class="asglist">${all.filter(s => match(s, W.q3)).map(s => person('e-rater', W.raters, s)).join('') || '<p class="muted">ບໍ່ພົບ</p>'}</div></div>`;
    // 2) ຜູ້ຖືກປະເມີນ
    const evaluatedPeople = all.filter(s => G(s.group));
    h += `<div class="card">${step(2, 'ຜູ້ຖືກປະເມີນ (ປະເມີນໃຜ)', W.emps.length, 'emps')}
      <div class="chips-row">${Object.entries(C.groups).map(([k, g]) => { const ps = evaluatedPeople.filter(s => s.group === k); const full = ps.length && ps.every(s => W.emps.includes(s.code));
        return ps.length ? `<button class="chip-btn ${full ? 'on' : ''}" data-act="easyGroup" data-g="${k}">${full ? '✓ ' : ''}${esc(g.name)} (${ps.length})</button>` : ''; }).join('')}</div>
      ${selBar(W.emps, 'emps')}<input class="in" id="e-q1" placeholder="ຄົ້ນຫາຊື່ / ພະແນກ / ຕຳແໜ່ງ" value="${esc(W.q1)}" style="margin:8px 0">
      <div class="asglist">${evaluatedPeople.filter(s => match(s, W.q1)).map(s => person('e-emp', W.emps, s)).join('') || '<p class="muted">ບໍ່ພົບ</p>'}</div></div>`;
    // 3) ຟອມ — ຈັດເປັນໂຟເດີ ຄືໃນ KPI 2026
    const KS = { sup: 'ຫົວໜ້າ', peer: 'ເພື່ອນ', team: 'ລູກນ້ອງ', year: '1–5 · ບໍ່ນັບ KPI' };
    // ມອບໝາຍແລ້ວ: ຄົນທີ່ເລືອກມີໄຟລ໌/ຟອມນີ້ແລ້ວ → ສະແດງຕິກ ແລະ ຕິກຊ້ຳບໍ່ໄດ້ (ໂໝດເອົາອອກ ຕິກໄດ້ປົກກະຕິ).
    // ໄຟລ໌ KPI ຫຼັກ ມີຜູ້ປະເມີນ 1 ຄົນ → ນັບວ່າມີແລ້ວ ບໍ່ວ່າໃຜ; ຟອມອື່ນ → ນັບສະເພາະຜູ້ປະເມີນທີ່ເລືອກ (ຖ້າເລືອກແລ້ວ)
    const EV = (A.B.hr || {}).evals || [];
    // ປະເມີນລວມ: ຜູ້ປະເມີນເກົ່າທີ່ຍັງບໍ່ສົ່ງ ແທນໄດ້ເລີຍ (ຕິກຜູ້ປະເມີນໃໝ່); ສົ່ງແລ້ວ = ລັອກ ຈົນກວ່າຈະເປີດຄືນຟອມ
    const one = id => id.startsWith('overall:') || (C.forms.find(f => f.id === id) || {}).kind === 'year';   // ຟອມທີ່ມີຜູ້ປະເມີນໄດ້ 1 ຄົນ
    const sent1 = (emp, by, id) => ((A.B.hr || {}).answers || []).some(a => a.emp === emp && a.by === by && a.form === (id.startsWith('overall:') ? 1 : 5) && a.status === 'sub');
    const has = (emp, id) => EV.filter(p => p.emp === emp && p.fid === id && (!W.raters.length || W.raters.includes(p.by) || (one(id) && sent1(emp, p.by, id))));
    const old1 = (emps, id) => W.remove || !one(id) ? [] : EV.filter(p => emps.includes(p.emp) && p.fid === id && !has(p.emp, id).length);
    const who = (emps, id) => one(id) && emps.length === 1 ? ' · ' + has(emps[0], id).map(p => nm(p.by)).join(', ') : '';
    const doneN = id => W.remove ? 0 : W.emps.filter(c => has(c, id).length).length;
    const done = id => W.emps.length > 0 && doneN(id) === W.emps.length;
    W.fids = W.fids.filter(i => !done(i));
    const pf = W.pf || (W.pf = {});   // ໂໝດແຍກຕາມຄົນ: ຟອມຂອງແຕ່ລະຄົນ {ລະຫັດ: [ຟອມ]}
    for (const c of Object.keys(pf)) pf[c] = pf[c].filter(i => W.remove || !has(c, i).length);
    const fidsOf = c => (W.per ? pf[c] || [] : W.fids), kfOf = c => fidsOf(c).filter(i => i.startsWith('overall:')).map(i => i.slice(8));
    const folders = foldersOf(C), selG = new Set(W.emps.map(c => (S(c) || {}).group).filter(Boolean));
    // ຍັງບໍ່ມີຜັງອົງກອນ: ເລືອກໄດ້ເລີຍ. ຕິກໄຟລ໌ KPI 1 ອັນ = ທຸກຄົນທີ່ເລືອກໃຊ້ໄຟລ໌ນັ້ນ (ຍ້າຍກຸ່ມຕາມ); ຫຼາຍອັນ = ແຕ່ລະຄົນໃຊ້ໄຟລ໌ຂອງກຸ່ມຕົນເອງ
    const ppl = W.emps.map(S).filter(Boolean), hasK = e => !!kpiOf(e.code), moveTo = e => (!W.remove && !hasK(e) && kfOf(e.code).length === 1 ? kfOf(e.code)[0] : e.group);   // ມີ KPI ແລ້ວ = ບໍ່ຍ້າຍກຸ່ມ
    const moves = ppl.filter(e => moveTo(e) !== e.group);
    const bad = ppl.filter(e => !hasK(e) && kfOf(e.code).length > 1 && !kfOf(e.code).includes(e.group));
    const noSub = [...new Set(ppl.filter(e => fidsOf(e.code).some(i => (C.forms.find(x => x.id === i) || {}).kind === 'team')).map(moveTo))].filter(g => !((G(g) || {}).split || {}).sub);
    const many = W.remove ? [] : ppl.filter(e => W.raters.filter(c => c !== e.code).length > 1 && fidsOf(e.code).some(one));
    const names = L => L.slice(0, 5).map(e => esc(e.name)).join(', ') + (L.length > 5 ? ` ແລະ ອີກ ${L.length - 5} ຄົນ` : '');
    const frow = id => {
      const f = id.startsWith('overall:') ? { name: (C.groups[id.slice(8)] || {}).folder || id, kind: 'overall', items: [] } : C.forms.find(x => x.id === id);   // ຫົວຂໍ້ຫຼັກ = ຊື່ໂຟເດີ
      if (!f) return '';
      const d = done(id), n = doneN(id);
      return `<label class="check frm"><input type="checkbox" class="e-fid" value="${esc(id)}" ${W.fids.includes(id) || d ? 'checked' : ''} ${d ? 'disabled' : ''}><span class="grow">${esc(f.name)}</span>
        ${d ? chip('ມອບໝາຍແລ້ວ' + who(W.emps, id), 'ok') : n ? chip(`ມອບໝາຍແລ້ວ ${n}/${W.emps.length} ຄົນ`, 'grey') : ''}${!d && old1(W.emps, id).length ? chip('ຈະແທນ ' + [...new Set(old1(W.emps, id).map(p => nm(p.by)))].join(', '), 'warn') : ''}${f.kind === 'overall' ? chip('KPI ລວມ', 'ok') : chip(KS[f.kind], 'teal') + chip(f.items.length + ' ຂໍ້', 'grey')}</label>`;
    };
    // ໄຟລ໌ KPI ຂອງແຕ່ລະຄົນ (KPI_<ຊື່>_2026) ຕາມໂຟເດີ: ຕິກ = ເລືອກຄົນນັ້ນ + ໄຟລ໌ KPI ຂອງກຸ່ມ. ຊື່ມາຈາກຂໍ້ມູນພະນັກງານ, ບໍ່ຢູ່ໃນໂຄດ
    // ຊື່ KPI_<ຊື່>_2026 ເປັນແຕ່ຊື່: ບອກສະຖານະແທ້ວ່າອັບໂຫລດ KPI ແລ້ວບໍ (ບໍ່ມີ = ຜູ້ປະເມີນຍັງກອກບໍ່ໄດ້)
    const kpiOk = c => { const k = kpiOf(c); return !!(k && k.status === 'ok'); };
    const kname = e => (kpiOk(e.code) ? kpiFile(e) : e.name);
    const kst = c => { const k = kpiOf(c); return k && k.status === 'ok' ? chip('ມີ KPI ແລ້ວ', 'ok') : `<a class="chip warn" href="#hr/work/kpi" title="ອັບໂຫລດ KPI ລາຍຄົນ">ຍັງບໍ່ອັບໂຫລດ KPI ›</a>`; };
    const prows = k => evaluatedPeople.filter(e => e.group === k && (kpiOk(e.code) || has(e.code, 'overall:' + k).length)).map(e => {   // ສະແດງແຕ່ຄົນທີ່ອັບໂຫລດ KPI ແລ້ວ
      const by = W.remove ? [] : has(e.code, 'overall:' + k).map(p => nm(p.by)), old = by.length ? [] : old1([e.code], 'overall:' + k).map(p => nm(p.by));
      return `<label class="check frm" style="padding-left:26px"><input type="checkbox" class="e-pk" value="${esc(e.code)}" data-g="${esc(k)}" ${by.length || (W.emps.includes(e.code) && W.fids.includes('overall:' + k)) ? 'checked' : ''} ${by.length ? 'disabled' : ''}>
        <span class="grow">${esc(kname(e))}</span>${by.length ? chip('ມອບໝາຍແລ້ວ · ' + by.join(', ') + (W.raters.length && has(e.code, 'overall:' + k).some(p => !W.raters.includes(p.by)) ? ' · ສົ່ງແລ້ວ — ເປີດຄືນຟອມກ່ອນ ຈຶ່ງປ່ຽນໄດ້' : ''), 'ok') : old.length ? chip('ຈະແທນ ' + old.join(', '), 'warn') : ''}${kst(e.code)}</label>`; }).join('');
    const folder = (name, ids) => `<details class="folder${ids.some(i => i.startsWith('overall:') && selG.has(i.slice(8))) ? ' mine' : ''}" open><summary>${ic('file')} <b>${esc(name)}</b>${ids.some(i => i.startsWith('overall:') && selG.has(i.slice(8))) ? ' ' + chip('ກຸ່ມຂອງຄົນທີ່ເລືອກ', 'ok') : ''}${ids.filter(i => W.fids.includes(i)).length ? ' ' + chip('ຕິກ ' + ids.filter(i => W.fids.includes(i)).length, 'teal') : ''}</summary>${ids.map(i => frow(i) + (i.startsWith('overall:') ? prows(i.slice(8)) : '')).join('')}</details>`;
    // ໂໝດແຍກຕາມຄົນ: ແຕ່ລະຄົນທີ່ເລືອກ ມີລາຍການຟອມຂອງຕົນ (ຟອມກຸ່ມຕົນເອງກ່ອນ, ກຸ່ມອື່ນຢູ່ໃນ "ຟອມອື່ນ")
    const pfRow = (c, id) => {
      const e = S(c), ov = id.startsWith('overall:'), f = ov ? { name: id === 'overall:' + e.group ? kname(e) : (C.groups[id.slice(8)] || {}).folder || id, kind: 'overall', items: [] } : C.forms.find(x => x.id === id);
      if (!f) return '';
      const d = !W.remove && has(c, id).length > 0, o = d ? [] : old1([c], id);
      return `<label class="check frm"><input type="checkbox" class="e-pf" data-emp="${esc(c)}" value="${esc(id)}" ${d || (pf[c] || []).includes(id) ? 'checked' : ''} ${d ? 'disabled' : ''}><span class="grow">${esc(f.name)}</span>
        ${d ? chip('ມອບໝາຍແລ້ວ' + who([c], id), 'ok') : o.length ? chip('ຈະແທນ ' + o.map(p => nm(p.by)).join(', '), 'warn') : ''}${ov ? (id === 'overall:' + e.group ? kst(c) : chip('KPI ລວມ', 'ok')) : chip(KS[f.kind], 'teal') + chip(f.items.length + ' ຂໍ້', 'grey')}</label>`;
    };
    const perList = () => ppl.map(e => {
      const own = (folders.find(f => f.ids.includes('overall:' + e.group)) || { ids: [] }).ids.concat(C.forms.filter(f => f.kind === 'year').map(f => f.id)), rest = folders.flatMap(f => f.ids).filter(i => !own.includes(i));
      const k = (pf[e.code] || []).length;
      return `<div class="pf-e"><div class="row"><b class="grow">${esc(e.name)}</b>${chip('ກຸ່ມ ' + G(e.group).name, 'teal')}${chip(k ? 'ຕິກ ' + k : 'ຍັງບໍ່ຕິກ', k ? 'teal' : 'grey')}</div>
        ${own.map(i => pfRow(e.code, i)).join('')}<details><summary class="muted small">ຟອມຂອງກຸ່ມອື່ນ (${rest.length})</summary>${rest.map(i => pfRow(e.code, i)).join('')}</details></div>`;
    }).join('');
    const nF = W.per ? W.emps.reduce((a, c) => a + fidsOf(c).length, 0) : W.fids.length;
    h += `<div class="card">${step(3, 'ເລືອກຟອມ (ຕິກໄດ້ຫຼາຍອັນ)', nF, W.per ? 'pf' : 'fids')}
      ${W.emps.length > 1 || W.per ? `<label class="check" style="margin-bottom:8px"><input type="checkbox" id="e-per" ${W.per ? 'checked' : ''}> <span><b>ເລືອກຟອມແຍກແຕ່ລະຄົນ</b> — ຜູ້ປະເມີນດຽວກັນ ໃຫ້ຟອມຕ່າງກັນແຕ່ລະຄົນ</span></label>` : ''}
      ${W.per ? (perList() || '<p class="muted">ເລືອກຜູ້ຖືກປະເມີນ (ຂັ້ນ 2) ກ່ອນ</p>') : `<p class="muted small" style="margin:0 0 8px">ຊື່ຟອມ ແລະ ໂຟເດີ ຕາມໄຟລ໌ KPI 2026 ທຸກຢ່າງ. ໄຟລ໌ KPI_..._2026 = ປະເມີນລວມ (ໃຫ້ຄະແນນລວມ) ຂອງກຸ່ມນັ້ນ. ເລືອກໄດ້ເລີຍ: ຕິກໄຟລ໌ KPI ອັນໃດ ຄົນທີ່ເລືອກຈະໃຊ້ໄຟລ໌ນັ້ນ.</p>
      ${folders.map(f => folder(f.name, f.ids)).join('')}`}</div>`;
    const n = W.raters.length * W.emps.reduce((a, c) => a + fidsOf(c).length, 0);
    h += `<div class="card"><label class="check"><input type="checkbox" id="e-remove" ${W.remove ? 'checked' : ''}> <span>ເອົາອອກ (ແທນການເພີ່ມ)</span></label></div>
      ${moves.length ? `<div class="alert info">ຈະຖືກຍ້າຍກຸ່ມ ຕາມໄຟລ໌ KPI ທີ່ຕິກ (ນ້ຳໜັກຄະແນນ ແລະ ຂໍ້ III–IV ຕາມໄຟລ໌ນັ້ນ): ${moves.slice(0, 5).map(e => `${esc(e.name)} → <b>ກຸ່ມ ${esc(C.groups[moveTo(e)].name)}</b>`).join(', ')}${moves.length > 5 ? ` ແລະ ອີກ ${moves.length - 5} ຄົນ` : ''}</div>` : ''}
      ${noSub.length ? `<div class="alert info">ໝາຍເຫດ: ກຸ່ມ ${noSub.map(g => esc(G(g).name)).join(', ')} ບໍ່ນັບຄະແນນຈາກລູກນ້ອງ (ຕາມຄູ່ມື) — ຟອມທີມ ກອກໄດ້ ແຕ່ບໍ່ເຂົ້າຄະແນນລວມ.</div>` : ''}
      ${bad.length ? `<div class="alert bad"><b>ຍັງບັນທຶກບໍ່ໄດ້:</b> ຕິກໄຟລ໌ KPI ຫຼາຍອັນ = ແຕ່ລະຄົນໃຊ້ໄຟລ໌ຂອງກຸ່ມຕົນເອງ, ແຕ່ ${names(bad)} ບໍ່ມີໄຟລ໌ຂອງກຸ່ມຕົນເອງໃນທີ່ຕິກ. ຕິກໄຟລ໌ KPI ອັນດຽວ ຫຼື ມອບໝາຍຄົນເຫຼົ່ານີ້ແຍກ.</div>` : ''}
      ${many.length ? `<div class="alert bad"><b>ຍັງບັນທຶກບໍ່ໄດ້:</b> ໄຟລ໌ KPI ແລະ ຟອມ KPI ລວມ ມີຜູ້ປະເມີນໄດ້ <b>1 ຄົນ</b> ຕໍ່ຜູ້ຖືກປະເມີນ — ເລືອກຜູ້ປະເມີນ (ຂັ້ນ 1) ໃຫ້ເຫຼືອ 1 ຄົນ.</div>` : ''}
      <div class="fbar no-print"><div class="fb-prog"><div class="t">${W.per ? `${W.raters.length} ຜູ້ປະເມີນ × ຟອມແຍກຕາມຄົນ` : `${W.raters.length} ຜູ້ປະເມີນ × ${W.emps.length} ຄົນ × ${W.fids.length} ຟອມ`} = <b>${n}</b> ລາຍການ</div></div>
      <button class="btn pri ${n && !bad.length && !many.length ? 'ready' : ''}" data-act="easySave" ${n && !bad.length && !many.length ? '' : 'disabled'}>${ic('check')} ${W.remove ? 'ເອົາອອກ' : 'ບັນທຶກ'}</button></div>`;
    return h;
  }

  // ---------- ມອບໝາຍ: ອັບໂຫລດ KPI → ແບບງ່າຍ → ນຳເຂົ້າ/ສົ່ງອອກ ----------
  function hrWork(mode) {
    if (mode === 'easy') return hrEasy();
    if (mode === 'io') return hrIO();
    if (mode === 'kpi') return hrKpiUp();
    if (mode) return notFound();
    return `<a class="card go" href="#hr/work/kpi"><div class="card-h">${ic('file')}<h3>ອັບໂຫລດ KPI ລາຍຄົນ</h3></div>
        <p class="muted small">ໄຟລ໌ KPI_ຊື່_2026.xlsx → ດ້ານ I ຂອງຄົນນັ້ນ</p></a>
      <a class="card go" href="#hr/work/easy" style="border:2px solid var(--accent)"><div class="card-h">${ic('check')}<h3>ມອບໝາຍແບບງ່າຍ</h3>${chip('ໃຊ້ອັນນີ້ກ່ອນ', 'ok')}</div>
        <p class="muted small">ຜູ້ປະເມີນ → ຜູ້ຖືກປະເມີນ → ຟອມ → ບັນທຶກ</p></a>
      <a class="card go" href="#hr/work/io"><div class="card-h">${ic('down')}<h3>ນຳເຂົ້າ / ສົ່ງອອກ ດ້ວຍ Excel</h3></div>
        <p class="muted small">ແກ້ຫຼາຍຄົນພ້ອມກັນໃນ Excel</p></a>`;
  }
  function hrHead() {
    const W = A.work && A.work.mode === 'head' ? A.work : (A.work = { mode: 'head', who: '', sel: [], q: '' });
    const people = A.B.staff.filter(s => s.active !== false).slice().sort((x, y) => x.name.localeCompare(y.name));
    const who = W.who ? S(W.who) : null;
    const step = (n, t) => `<div class="card-h"><span class="snum">${n}</span><h3>${t}</h3></div>`;
    let h = `<a class="back" href="#hr/staff">${ic('back')} ລາຍຊື່</a><h2>ຕັ້ງຫົວໜ້າໂດຍກົງ</h2>
      <p class="muted small">ຫົວໜ້າໂດຍກົງ ເຫັນຜົນຂອງລູກນ້ອງຫຼັງປະກາດຜົນ. ບໍ່ແມ່ນການມອບໝາຍຟອມ — ມອບໝາຍຢູ່ ຈັດການ › ມອບໝາຍ.</p>
      <div class="card">${step(1, 'ເລືອກຫົວໜ້າ')}<select class="in" id="w-who"><option value="">— ກົດເລືອກຊື່ —</option>${people.map(s => `<option value="${esc(s.code)}" ${W.who === s.code ? 'selected' : ''}>${esc(s.name)} · ${esc(s.pos || '')} · ${esc(s.dept || '')}</option>`).join('')}</select></div>`;
    if (!who) return h;
    const q = (W.q || '').trim().toLowerCase();
    const cands = people.filter(s => s.code !== W.who && (!q || (s.name + ' ' + s.code + ' ' + (s.dept || '') + ' ' + (s.pos || '')).toLowerCase().includes(q)));
    h += `<div class="card">${step(2, 'ຕິກພະນັກງານທີ່ຢູ່ໃຕ້')} ${chip('ເລືອກແລ້ວ ' + W.sel.length + ' ຄົນ', W.sel.length ? 'teal' : 'grey')}
      <input class="in" id="w-q" placeholder="ຄົ້ນຫາຊື່ / ພະແນກ / ຕຳແໜ່ງ" value="${esc(W.q)}" style="margin:8px 0">
      <div class="asglist">${cands.map(s => `<label class="check" style="border-bottom:1px solid var(--line)"><input type="checkbox" class="w-c" value="${esc(s.code)}" ${W.sel.includes(s.code) ? 'checked' : ''}>
        <span class="grow">${esc(s.name)} <span class="muted small">${esc(s.dept || '')} · ${esc(s.pos || '')}</span></span>
        ${s.sup && s.sup !== W.who ? chip('ຫົວໜ້າ: ' + nm(s.sup), 'grey') : ''}${G(s.group) ? '' : chip('ບໍ່ຖືກປະເມີນ', 'grey')}</label>`).join('') || '<p class="muted">ບໍ່ພົບ</p>'}</div>
      <p class="muted small">ຄົນທີ່ເຄີຍຢູ່ໃຕ້ແລ້ວບໍ່ຕິກ = ເອົາອອກຈາກທີມ.</p></div>
      <div class="fbar no-print"><div class="fb-prog"><div class="t">ຕິກແລ້ວ ຢ່າລືມກົດ "ບັນທຶກ"</div></div><button class="btn pri" data-act="workSave">${ic('check')} ບັນທຶກ</button></div>`;
    return h;
  }
  const workInit = who => ({ sel: A.B.staff.filter(s => s.active !== false && s.sup === who).map(s => s.code) });

  // ---------- ນຳເຂົ້າ / ສົ່ງອອກ ການມອບໝາຍ (Excel / CSV) ----------
  const IO_HEAD = ['ລະຫັດຜູ້ຖືກປະເມີນ', 'ຊື່ຜູ້ຖືກປະເມີນ', 'ລະຫັດຜູ້ປະເມີນ', 'ຊື່ຜູ້ປະເມີນ', 'ຟອມ'];
  // ຊື່ຟອມຂອງຄູ່ນີ້: KPI ລວມ = ຊື່ໄຟລ໌ຂອງຄົນນັ້ນ (ອັບໂຫລດແລ້ວ). ສົ່ງອອກ/ນຳເຂົ້າ Excel ໃຊ້ fidName (ຊື່ກຸ່ມ) ຄືເກົ່າ
  const pairFile = (emp, id) => { const e = S(emp); return (e && id === 'overall:' + e.group && (kpiOf(emp) || {}).status === 'ok' && kpiFile(e)) || fidName(id); };
  const fidName = id => {
    if (!id) return '';
    if (id.startsWith('overall:')) { const g = A.B.config.groups[id.slice(8)] || {}; return g.file || (g.name ? 'ປະເມີນລວມ (' + g.name + ')' : id); }
    const f = A.B.config.forms.find(x => x.id === id); return f ? f.name : id;
  };
  function parseCsv(text) {
    const first = text.split(/\r?\n/).find(l => l.trim()) || '';
    const d = first.includes('\t') ? '\t' : (first.split(';').length > first.split(',').length ? ';' : ',');
    const out = []; let row = [], cur = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
      else if (c === '"') q = true;
      else if (c === d) { row.push(cur); cur = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cur); out.push(row); row = []; cur = ''; }
      else cur += c;
    }
    row.push(cur); if (row.some(x => x.trim())) out.push(row);
    return out.filter(r => r.some(x => String(x).trim()));
  }
  // ແຕ່ລະແຖວ → ກວດ: ຄົນ, ຜູ້ປະເມີນ, ຟອມ (ຊື່ໄຟລ໌ ຫຼື ລະຫັດຟອມ). Excel ມັກຕັດເລກ 0 ໜ້າລະຫັດ (0071 → 71) — ແກ້ໃຫ້
  function ioCheck(raw) {
    const norm = s => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
    const person = c => { c = norm(c).toUpperCase(); return S(c) || (/^\d{1,3}$/.test(c) ? S(c.padStart(4, '0')) : null); };
    const e = person(raw.emp), by = person(raw.by), t = norm(raw.form);
    const r = { line: raw.line, emp: e && e.code, by: by && by.code, ename: e ? e.name : norm(raw.emp), bname: by ? by.name : norm(raw.by) };
    if (!e || !G(e.group)) return Object.assign(r, { err: e ? 'ຄົນນີ້ບໍ່ຖືກປະເມີນ (ບໍ່ມີກຸ່ມ KPI)' : 'ບໍ່ພົບຜູ້ຖືກປະເມີນ' });
    if (!by) return Object.assign(r, { err: 'ບໍ່ພົບຜູ້ປະເມີນ' });
    if (by.code === e.code) return Object.assign(r, { err: 'ປະເມີນຕົນເອງບໍ່ໄດ້' });
    const C = A.B.config;
    let fid = '';
    if (t === 'overall') fid = 'overall:' + e.group;
    else {
      const g = Object.entries(C.groups).find(([, x]) => x.file && norm(x.file) === t);
      if (g) fid = 'overall:' + g[0];
      else { const f = C.forms.find(x => x.id === t || norm(x.name) === t); fid = f ? f.id : ''; }
    }
    if (!fid) return Object.assign(r, { err: 'ບໍ່ພົບຟອມ "' + t + '"' });
    // ເລືອກໄດ້ເລີຍ (ຍັງບໍ່ມີຜັງອົງກອນ): ໄຟລ໌ KPI ຂອງກຸ່ມອື່ນ = ຍ້າຍຄົນນີ້ໄປກຸ່ມນັ້ນ
    const note = fid.startsWith('overall:') && fid !== 'overall:' + e.group ? 'ຍ້າຍໄປກຸ່ມ ' + C.groups[fid.slice(8)].name : '';
    return Object.assign(r, { fid, fname: fidName(fid), note });
  }
  // rows (array of arrays) → [{line, emp, by, form}]. ມີຫົວຕາຕະລາງ ກໍອ່ານຕາມຫົວ; ບໍ່ມີ = ລຳດັບ: ລະຫັດຄົນຖືກປະເມີນ, [ຊື່], ລະຫັດຜູ້ປະເມີນ, [ຊື່], ຟອມ (ຫຼື 3 ຖັນ)
  function ioRows(rows) {
    let c = { emp: 0, by: 2, form: 4 };
    const hi = rows.findIndex(r => r.some(x => /ລະຫັດ/.test(String(x))));
    if (hi >= 0) {
      const h = rows[hi].map(x => String(x)), emp = h.findIndex(x => /ລະຫັດ.*ຖືກ/.test(x)), by = h.findIndex(x => /ລະຫັດ/.test(x) && !/ຖືກ/.test(x)), form = h.findIndex(x => /ຟອມ|ໄຟລ໌/.test(x));
      if (emp >= 0 && by >= 0 && form >= 0) c = { emp, by, form }; else c = { emp: 0, by: 1, form: 2 };
      rows = rows.slice(hi + 1);
    } else if (rows[0] && rows[0].length <= 3) c = { emp: 0, by: 1, form: 2 };
    return rows.map((r, i) => ({ line: i + 1, emp: r[c.emp], by: r[c.by], form: r[c.form] })).filter(x => String(x.emp || x.by || x.form || '').trim());
  }
  function hrIO() {
    const IO = A.io || (A.io = { checked: null, replace: false, text: '', name: '' });
    const H = A.B.hr;
    let h = `<a class="back" href="#hr/work">${ic('back')} ມອບໝາຍ</a><h2>ນຳເຂົ້າ / ສົ່ງອອກ ດ້ວຍ Excel</h2>`;
    if (!openRound()) return h + `<div class="card"><p>ເຮັດໄດ້ເມື່ອມີຮອບທີ່ເປີດຢູ່ (HR › ຮອບປະເມີນ).</p></div>`;
    const step = (n, t) => `<div class="card-h"><span class="snum">${n}</span><h3>${t}</h3></div>`;
    h += `<div class="card">${step(1, 'ດາວໂຫຼດ ໄຟລ໌ Excel')}
      <p class="muted small">1 ແຖວ = 1 ການມອບໝາຍ: <b>ຜູ້ປະເມີນ ປະເມີນ ຄົນຖືກປະເມີນ ດ້ວຍ ຟອມ</b>. ຄົນດຽວກັນໃຊ້ຫຼາຍຟອມ ກໍຂຽນຫຼາຍແຖວ.</p>
      <div style="display:grid;gap:10px"><button class="btn pri block" data-act="ioExport">${ic('down')} ດາວໂຫຼດຂອງທີ່ມີຢູ່ດຽວນີ້ (${H ? H.evals.length : 0} ແຖວ)</button><button class="btn block" data-act="ioTemplate">${ic('file')} ດາວໂຫຼດຕົວຢ່າງເປົ່າ</button><button class="btn block" data-act="ioCodes">${ic('users')} ດາວໂຫຼດລາຍຊື່ ແລະ ລະຫັດ</button></div></div>
      <div class="card">${step(2, 'ແກ້ໃນ Excel')}
        <div class="scroll"><table class="tbl small"><thead><tr>${IO_HEAD.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody><tr><td>0071</td><td>ຊື່...</td><td>0002</td><td>ຊື່...</td><td>KPI_ຫົວໜ້າຂະແໜງ_2026</td></tr></tbody></table></div>
        <p class="muted small" style="margin-top:8px">ຕ້ອງມີ 3 ຢ່າງ: <b>ລະຫັດ</b> ຄົນຖືກປະເມີນ, <b>ລະຫັດ</b> ຜູ້ປະເມີນ, <b>ຊື່ຟອມ</b> (ຊື່ໄຟລ໌ KPI 2026 ຕາມທີ່ຢູ່ໃນ HR › ຟອມ). ຖັນຊື່ຄົນ ບໍ່ບັງຄັບ. ຖ້າ Excel ຕັດເລກ 0 ຫນ້າລະຫັດ (0071 ເປັນ 71) ລະບົບແກ້ໃຫ້.</p></div>
      <div class="card">${step(3, 'ນຳເຂົ້າ')}
        <label class="btn" style="cursor:pointer">${ic('down')} ເລືອກໄຟລ໌ (.xlsx ຫຼື .csv)<input type="file" id="io-file" accept=".xlsx,.csv,.tsv,.txt" hidden></label>
        <p class="muted small" style="margin:10px 0 4px">ຫຼື ກັອບຈາກ Excel ມາວາງ:</p>
        <textarea class="in" id="io-text" rows="5" placeholder="0071\t\t0002\t\tKPI_ຫົວໜ້າຂະແໜງ_2026">${esc(IO.text)}</textarea>
        <button class="btn block" data-act="ioCheck" style="margin-top:8px">${ic('check')} ກວດເບິ່ງກ່ອນ</button></div>`;
    const ck = IO.checked;
    if (ck) {
      const okRows = ck.filter(x => !x.err), bad = ck.length - okRows.length;
      h += `<div class="card"><div class="card-h"><h3>ຜົນການກວດ${IO.name ? ' — ' + esc(IO.name) : ''}</h3>${chip('ຖືກ ' + okRows.length, 'ok')}${bad ? chip('ຜິດ ' + bad, 'bad') : ''}</div>
        ${bad ? `<div class="alert">ແຖວສີແດງຈະຖືກຂ້າມ. ແກ້ໃນ Excel ແລ້ວນຳເຂົ້າໃໝ່ ຖ້າຕ້ອງການ.</div>` : ''}
        <div class="scroll"><table class="tbl small"><thead><tr><th>ແຖວ</th><th>ຄົນຖືກປະເມີນ</th><th>ຜູ້ປະເມີນ</th><th>ຟອມ</th><th></th></tr></thead><tbody>
        ${ck.slice(0, 300).map(x => `<tr${x.err ? ' style="background:var(--bad-2)"' : ''}><td>${x.line}</td><td>${esc(x.ename)}</td><td>${esc(x.bname)}</td><td>${esc(x.fname || '')}</td><td>${x.err ? `<b style="color:var(--bad)">${esc(x.err)}</b>` : '✓' + (x.note ? ` <span class="muted small">${esc(x.note)}</span>` : '')}</td></tr>`).join('')}</tbody></table></div>
        ${ck.length > 300 ? `<p class="muted small">ສະແດງ 300 ແຖວແຣກ ຈາກ ${ck.length}</p>` : ''}
        <label class="check" style="margin-top:8px"><input type="checkbox" id="io-replace" ${IO.replace ? 'checked' : ''}> <span>ແທນທີ່ຂອງເກົ່າ ຂອງຄົນ/ປະເພດຟອມທີ່ມີໃນໄຟລ໌ (ບໍ່ຕິກ = ເພີ່ມຕໍ່ ບໍ່ລຶບຂອງເກົ່າ)</span></label>
        <button class="btn pri block ${okRows.length ? 'ready' : ''}" data-act="ioApply" style="margin-top:10px" ${okRows.length ? '' : 'disabled'}>${ic('check')} ນຳເຂົ້າ ${okRows.length} ແຖວ</button></div>`;
    }
    return h;
  }
  // ---------- ອັບໂຫລດ KPI ລາຍຄົນ: ໄຟລ໌ KPI_<ຊື່>_2026.xlsx → ດ້ານ I ຂອງຄົນນັ້ນ ----------
  const nameKey = s => String(s || '').replace(/\.xlsx$/i, '').replace(/^KPI\s*[_\-]?\s*/i, '').replace(/_\d{4}.*$/, '').replace(/^(ທ້າວ|ນາງ|ທ່ານ)\s*/, '').replace(/[\s\u0ec8-\u0ecb]/g, '');
  async function kupLoad(files) {
    const evd = A.B.staff.filter(s => s.active !== false && G(s.group));
    const find = n => { const k = nameKey(n); return k ? evd.filter(s => nameKey(s.name) === k) : []; };
    const out = [];
    for (const f of files) {
      const row = { file: f.name, emp: '', items: [], ex: undefined, err: '' };
      try {
        const x = await readXlsx(f, true);
        row.items = x.items.map(i => ({ n: i.n, t: i.t, u: i.u, target: i.tg, w: i.w })); row.ex = x.ex;
        const m = find(f.name).length ? find(f.name) : find(x.who);
        if (m.length === 1) row.emp = m[0].code;
      } catch (e) { row.err = 'ອ່ານໄຟລ໌ບໍ່ໄດ້'; }
      out.push(row);
    }
    A.kup = (A.kup || []).concat(out); render();
  }
  function kupRows() {
    return (A.kup || []).map(x => {
      if (x.err && !x.items.length) return x;
      const e = S(x.emp), g = e && G(e.group), sum = wsumOf(x.items);
      const err = !x.items.length ? 'ບໍ່ພົບຕົວຊີ້ວັດດ້ານ I' : !e ? 'ເລືອກພະນັກງານ' : !g ? 'ຄົນນີ້ບໍ່ມີກຸ່ມ KPI'
        : !fileW(x.ex, sum) && Math.abs(sum - g.w[0]) > 0.01 ? `ນ້ຳໜັກ ${sum}% ≠ ${g.w[0]}% (${g.name})` : (A.kup.filter(y => y.emp === x.emp).length > 1 ? 'ຊື່ຊ້ຳກັບໄຟລ໌ອື່ນ' : '');
      return Object.assign({}, x, { err, sum });
    });
  }
  // ນ້ຳໜັກເອົາຕາມໄຟລ໌ — ບອກ HR ຖ້າຕ່າງຈາກກຸ່ມ ຫຼື ລວມບໍ່ເຖິງ 100%
  const wNote = x => {
    const w = fileW(x.ex, x.sum), g = G((S(x.emp) || {}).group), t = w ? w.reduce((s, v) => s + v, 0) : 100;
    return (w && g && w.join() !== g.w.join() ? ` <span class="muted small">ຕາມໄຟລ໌ ${w.join('/')} (ກຸ່ມ ${g.w.join('/')})</span>` : '') + (t < 99.99 ? ` <b style="color:var(--bad)">ລວມພຽງ ${t}% — ຄະແນນສູງສຸດ ${t}%</b>` : '');
  };
  function hrKpiUp() {
    let h = `<a class="back" href="#hr/work">${ic('back')} ມອບໝາຍ</a><h2>ອັບໂຫລດ KPI ລາຍຄົນ</h2>`;
    if (!openRound()) return h + `<div class="card"><p>ເຮັດໄດ້ເມື່ອມີຮອບທີ່ເປີດຢູ່ (HR › ຮອບປະເມີນ).</p></div>`;
    // ບໍ່ມີສິດ = server ປະຕິເສດການບັນທຶກ → ບອກກ່ອນ ບໍ່ໃຫ້ອັບໂຫລດແລ້ວຄິດວ່າສຳເລັດ
    if (!can('kpiReview') && !can('peers')) return h + `<div class="alert bad">ບັນຊີນີ້ ຍັງບໍ່ມີສິດ <b>ອັບໂຫລດ KPI ລາຍຄົນ</b> — ອັບໂຫລດແລ້ວຈະບໍ່ຖືກບັນທຶກ. ໃຫ້ Admin ຕິກສິດນີ້ໃຫ້ບົດບາດຂອງທ່ານ ໃນ ຈັດການ › ສິດ ແລະ ໜ້າທີ່, ແລ້ວເຂົ້າລະບົບໃໝ່.</div>`;
    const evd = A.B.staff.filter(s => s.active !== false && G(s.group)), has = new Set(A.B.kpi.filter(k => k.status === 'ok').map(k => k.emp));
    const miss = evd.filter(s => !has.has(s.code)), rows = kupRows(), ok = rows.filter(x => !x.err);
    h += `<div class="card"><p class="muted small" style="margin-top:0">ເລືອກໄຟລ໌ KPI_ຊື່_2026.xlsx (ເລືອກຫຼາຍໄຟລ໌ພ້ອມກັນໄດ້). ລະບົບອ່ານຕົວຊີ້ວັດດ້ານ I ແລະ ຈັບຄູ່ກັບພະນັກງານຕາມຊື່ໄຟລ໌. ບັນທຶກແລ້ວ ກອກຟອມປະເມີນລວມໄດ້ເລີຍ.</p>
      <label class="btn block">${ic('down')} ເລືອກໄຟລ໌ Excel<input type="file" id="kup-file" accept=".xlsx" multiple hidden></label></div>`;
    const nBad = rows.length - ok.length;
    if (rows.length) h += `<div class="card">${nBad ? `<div class="alert bad" style="margin-top:0"><b>${nBad} ໄຟລ໌ມີບັນຫາ</b> (ແຖວສີແດງ) — ຈະບໍ່ຖືກບັນທຶກ ຈົນກວ່າຈະແກ້: ເລືອກພະນັກງານ ຫຼື ແກ້ນ້ຳໜັກໃນໄຟລ໌ ແລ້ວເລືອກໄຟລ໌ໃໝ່.</div>` : ''}<div class="scroll"><table class="tbl small"><thead><tr><th>ໄຟລ໌</th><th>ພະນັກງານ</th><th class="n">ຂໍ້</th><th></th></tr></thead><tbody>
      ${rows.map((x, i) => `<tr${x.err ? ' style="background:var(--bad-2)"' : ''}><td>${esc(x.file)}</td>
        <td><select class="in kup-emp" data-i="${i}" aria-label="ພະນັກງານຂອງໄຟລ໌ ${esc(x.file)}"><option value="">— ເລືອກ</option>${evd.map(s => `<option value="${esc(s.code)}" ${s.code === x.emp ? 'selected' : ''}>${esc(s.name)} (${esc(s.code)})</option>`).join('')}</select></td>
        <td class="n">${x.items.length}</td><td>${x.err ? `<b style="color:var(--bad)">${esc(x.err)}</b>` : '✓ ' + x.sum + '%' + wNote(x) + (has.has(x.emp) ? ' <span class="muted small">(ແທນທີ່ຂອງເກົ່າ)</span>' : '')}</td></tr>`).join('')}</tbody></table></div>
      <button class="btn pri block ${ok.length ? 'ready' : ''}" data-act="kpiUpSave" style="margin-top:10px" ${ok.length ? '' : 'disabled'}>${ic('check')} ບັນທຶກ ${ok.length} ຄົນ</button></div>`;
    h += `<div class="card"><div class="card-h">${ic('file')}<h3>ມີ KPI ແລ້ວ ${evd.length - miss.length} / ${evd.length} ຄົນ</h3></div>
      ${miss.length ? `<details open><summary>ຍັງບໍ່ມີ ${miss.length} ຄົນ</summary><p class="small">${miss.map(s => esc(s.name)).join(', ')}</p></details>` : '<p class="muted">ຄົບທຸກຄົນ</p>'}</div>`;
    return h;
  }
  async function ioLoad(file) {
    const name = file.name;
    let rows;
    if (/\.xlsx$/i.test(name)) {
      const x = await xlsxRows(file);
      rows = x.map(o => { const n = Math.max(0, ...Object.keys(o).map(Number)); return Array.from({ length: n }, (_, i) => (o[i + 1] == null ? '' : String(o[i + 1]))); });
    } else rows = parseCsv((await file.text()).replace(/^﻿/, ''));
    return { rows, name };
  }

  // ---------- form library (ຄັງຟອມ) ----------
  const fmtItems = its => (its || []).map(i => `${i.t} | ${i.u || '%'} | ${i.tg || ''} | ${i.w}`).join('\n');
  const parseItems = text => text.split('\n').map(l => l.trim()).filter(Boolean).map(l => {
    const p = l.split('|').map(x => x.trim());
    if (p.length < 4) return { t: l, u: '%', tg: '', w: NaN };
    const [u, tg, w] = p.slice(-3);
    return { t: p.slice(0, -3).join(' | '), u: u || '%', tg, w: w === '' ? NaN : Number(w) };
  });
  const wsumOf = its => Math.round(its.reduce((s, i) => s + (Number(i.w) || 0), 0) * 100) / 100;
  async function xlsxRows(file) {
    const buf = new Uint8Array(await file.arrayBuffer()), dv = new DataView(buf.buffer), td = new TextDecoder();
    let e = buf.length - 22; while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error('zip');
    const cnt = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true); const files = {};
    for (let k = 0; k < cnt; k++) {
      const nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true);
      files[td.decode(buf.subarray(p + 46, p + 46 + nl))] = [dv.getUint16(p + 10, true), dv.getUint32(p + 20, true), dv.getUint32(p + 42, true)];
      p += 46 + nl + xl + cl;
    }
    const get = async name => {
      const f = files[name]; if (!f) return null;
      const [m, cs, off] = f, st = off + 30 + dv.getUint16(off + 26, true) + dv.getUint16(off + 28, true), raw = buf.subarray(st, st + cs);
      return td.decode(m === 0 ? raw : await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    };
    const xml = async name => { const t = await get(name); return t ? new DOMParser().parseFromString(t, 'application/xml') : null; };
    const sst = await xml('xl/sharedStrings.xml');
    const strs = sst ? [...sst.getElementsByTagName('si')].map(si => [...si.getElementsByTagName('t')].map(t => t.textContent).join('')) : [];
    const sheet = Object.keys(files).filter(f => /^xl\/worksheets\/sheet\d+\.xml$/.test(f)).sort()[0];
    const sh = sheet && await xml(sheet); if (!sh) throw new Error('sheet');
    const colNo = ref => { let c = 0; for (const ch of ref.replace(/\d+/g, '')) c = c * 26 + ch.charCodeAt(0) - 64; return c; };
    const rows = [...sh.getElementsByTagName('row')].map(r => {
      const o = {};
      for (const c of r.getElementsByTagName('c')) {
        const v = c.getElementsByTagName('v')[0], t = c.getAttribute('t'); let val = null;
        if (t === 's' && v) val = strs[Number(v.textContent)];
        else if (t === 'inlineStr') val = [...c.getElementsByTagName('t')].map(x => x.textContent).join('');
        else if (v) val = t === 'str' ? v.textContent : Number(v.textContent);
        if (val != null && val !== '') o[colNo(c.getAttribute('r'))] = val;
      }
      return o;
    });
    return rows;
  }
  // sec1: ໄຟລ໌ KPI ລາຍຄົນ — ເອົາແຕ່ດ້ານ I (ເຖິງແຖວ "ລວມ" ທຳອິດ) + ຊື່ພະນັກງານໃນໄຟລ໌
  async function readXlsx(file, sec1) {
    const rows = await xlsxRows(file);
    const has = (o, s) => Object.values(o).some(v => typeof v === 'string' && v.includes(s));
    const hi = rows.findIndex(o => has(o, 'ນ້ຳໜັກ') && has(o, 'ຕົວຊີ້ວັດ'));
    if (hi < 0) throw new Error('header');
    const cols = {};
    for (const [c, v] of Object.entries(rows[hi])) {
      if (typeof v !== 'string') continue;
      if (v.includes('ລ/ດ')) cols.n = c; else if (v.includes('ຕົວຊີ້ວັດ')) cols.t = c; else if (v.includes('ຫົວໜ່ວຍ')) cols.u = c;
      else if (v.includes('ເປົ້າໝາຍ')) cols.tg = c; else if (v.includes('ນ້ຳໜັກ')) cols.w = c;
    }
    let body = rows.slice(hi + 1);
    if (sec1) { const end = body.findIndex(o => typeof o[cols.n] === 'string' && o[cols.n].includes('ລວມ')); if (end >= 0) body = body.slice(0, end); }
    // ເປົ້າໝາຍ 0.8 (Excel ຮູບແບບ %) → "80%"; n = ເລກ ລ/ດ ໃນ Excel (ບາງໄຟລ໌ຂ້າມເລກ ເຊັ່ນ 1,3,4)
    const tgOf = o => { const v = o[cols.tg], u = String(o[cols.u] || '%'); return v == null ? '' : typeof v === 'number' && v > 0 && v <= 1 && u === '%' ? Math.round(v * 10000) / 100 + '%' : String(v); };
    const rowOf = o => ({ n: o[cols.n], t: String(o[cols.t]).replace(/\s+/g, ' ').trim(), u: String(o[cols.u] || '%'), tg: tgOf(o), w: Number(o[cols.w]) || 0 });
    const items = body.filter(o => typeof o[cols.n] === 'number' && o[cols.t]).map(rowOf);
    if (items.length && wsumOf(items) <= 1.5) items.forEach(i => { i.w = Math.round(i.w * 10000) / 100; });   // Excel keeps 0.18 for 18%
    if (!sec1) return items;
    const who = Object.values(rows.find(o => Object.values(o).some(v => typeof v === 'string' && /Name and surname|ຊື່ ແລະ ນາມສະກຸນ/.test(v))) || {}).find(v => typeof v === 'string' && v.includes(':'));
    // ດ້ານ II/III/IV ຕາມໄຟລ໌ (ນ້ຳໜັກ Excel ເປັນສ່ວນ 0.07 → 7): ສ່ວນທີ່ນ້ຳໜັກລວມ = 0 ຂ້າມ (ໃຊ້ຄ່າຂອງກຸ່ມ)
    const raw = { II: [], III: [], IV: [] }, hd = {}; let sec = null;
    for (const o of rows.slice(hi + 1)) {
      const head = Object.values(o).find(v => typeof v === 'string' && /^\s*(I{1,3}|IV)\.\s/.test(v));
      if (head) { sec = head.match(/^\s*(I{1,3}|IV)\./)[1]; const p = head.match(/\((\d+(?:\.\d+)?)\s*%\)/); if (p) hd[sec] = Number(p[1]); continue; }
      if (raw[sec] && typeof o[cols.n] === 'number' && o[cols.t]) raw[sec].push(rowOf(o));
    }
    for (const L of Object.values(raw)) if (L.length && wsumOf(L) <= 1.5) L.forEach(i => { i.w = Math.round(i.w * 10000) / 100; });
    const ex = {}, pos = L => L.length && wsumOf(L) > 0;
    if (['I', 'II', 'III', 'IV'].every(k => hd[k] != null)) ex.w = [hd.I, hd.II, hd.III, hd.IV];
    if (pos(raw.II)) { ex.ii = {}; ex.iiRows = []; for (const i of raw.II) { const k = /ລູກນ້ອງ/.test(i.t) ? 'sub' : /ເພື່ອນ/.test(i.t) ? 'peer' : /ເສຍສະຫຼະ/.test(i.t) ? 'sac' : /ຫົວໜ້າ/.test(i.t) ? 'sup' : null; if (k) { ex.ii[k] = (ex.ii[k] || 0) + i.w; ex.iiRows.push(Object.assign({ k }, i)); } } }
    if (pos(raw.III)) ex.iii = raw.III;
    if (pos(raw.IV)) ex.iv = raw.IV; else if (raw.IV.length) ex.iv0 = raw.IV;
    return { items, who: who ? who.split(':').pop().trim() : '', ex: Object.keys(ex).length ? ex : undefined };
  }
  const formUsers = id => {
    return Object.values(A.B.config.groups).filter(g => Object.values(g.fs || {}).includes(id)).map(g => g.name);
  };
  function hrForms(id) {
    if (id) return hrFormEdit(id);
    const C = A.B.config, locked = A.B.rounds.some(r => r.status === 'eval');
    let h = locked ? `<div class="alert">ກຳລັງປະເມີນຢູ່ — ແກ້ຟອມບໍ່ໄດ້ຈົນກວ່າຈະປິດຮອບ</div>` :
      '';
    h += `<div class="card"><div class="card-h">${ic('file')}<h3>ຄັງຟອມ (${C.forms.length})</h3></div>`
      + C.forms.map(f => {
        if (f.kind === 'year') return `<div class="frow"><div class="grow"><b>${esc(f.name)}</b><div class="muted small">${esc(FORM_KINDS.year)} · ${f.items.length} ຂໍ້ · ຕາມໄຟລ໌ Excel</div><div style="margin-top:4px">${chip('ໃຊ້ໄດ້ທຸກກຸ່ມ', 'teal')} ${chip('ບໍ່ນັບເຂົ້າ KPI', 'grey')}</div></div></div>`;
        const u = formUsers(f.id);
        return `<div class="frow"><div class="grow"><b>${esc(f.name)}</b><div class="muted small">${f.folder ? '📁 ' + esc(f.folder) + ' · ' : ''}${esc(FORM_KINDS[f.kind])} · ${f.items.length} ຂໍ້ · ນ້ຳໜັກລວມ ${wsumOf(f.items)}</div>
          <div style="margin-top:4px">${u.length ? u.map(x => chip(x, 'teal')).join(' ') : chip('ບໍ່ມີກຸ່ມໃດໃຊ້', 'grey')}</div></div>
          <span class="acts"><a class="btn sm" href="#hr/forms/${esc(f.id)}">ແກ້</a> <button class="btn sm bad" data-act="formDel" data-id="${esc(f.id)}" ${locked ? 'disabled' : ''}>ລຶບ</button></span></div>`;
      }).join('')
      + `<div class="btns"><label class="btn pri" ${locked ? 'style="opacity:.5;pointer-events:none"' : ''}>${ic('down')} ເພີ່ມຟອມຈາກໄຟລ໌ Excel<input type="file" id="f-xlsx" accept=".xlsx" hidden></label>
        <a class="btn" href="#hr/forms/new">+ ເພີ່ມຟອມເປົ່າ</a></div></div>`;
    h += `<fieldset id="fsel" ${locked ? 'disabled' : ''} style="border:0;padding:0;margin:0"><div class="card"><div class="card-h">${ic('target')}<h3>ແຕ່ລະກຸ່ມ ໃຊ້ຟອມໃດ</h3></div>
      `
      + Object.entries(C.groups).map(([gk, g]) => `<details data-gk="${gk}" open style="margin-bottom:8px"><summary><b>${esc(g.name)}</b></summary>`
        + ['sup', 'peer'].concat(g.split.sub > 0 ? ['team'] : []).map(k => `<div class="f"><span>${esc(FORM_KINDS[k])}</span>`
          + (C.forms.filter(f => f.kind === k).map(f => `<label class="check"><input type="radio" name="fs-${gk}-${k}" value="${esc(f.id)}" ${(g.fs || {})[k] === f.id ? 'checked' : ''}><span class="grow">${esc(f.name)}</span></label>`).join('')
            || '<span class="muted small">ຍັງບໍ່ມີຟອມປະເພດນີ້ — ເພີ່ມຟອມກ່ອນ</span>') + '</div>').join('') + '</details>').join('')
      + `<button class="btn pri block" data-act="fsSave">${ic('check')} ບັນທຶກການເລືອກ</button></div></fieldset>`;
    return h;
  }
  function hrFormEdit(id) {
    const C = A.B.config, locked = A.B.rounds.some(r => r.status === 'eval');
    const F = A.fdraft && A.fdraft.id === id ? A.fdraft : id === 'new' ? { id: 'new', name: '', kind: 'sup', items: [] } : C.forms.find(f => f.id === id && f.kind !== 'year');
    if (!F) return notFound();
    const users = id === 'new' ? [] : formUsers(F.id);
    return `<a class="back" href="#hr/forms">${ic('back')} ຄັງຟອມ</a><h2>${id === 'new' ? 'ເພີ່ມຟອມໃໝ່' : 'ແກ້ຟອມ'}</h2>
      ${locked ? '<div class="alert">ກຳລັງປະເມີນຢູ່ — ແກ້ຟອມບໍ່ໄດ້ຈົນກວ່າຈະປິດຮອບ</div>' : ''}
      <fieldset ${locked ? 'disabled' : ''} style="border:0;padding:0;margin:0"><div class="card">
      <label class="f"><span>ຊື່ຟອມ</span><input class="in" id="f-name" value="${esc(F.name)}"></label>
      <label class="f"><span>ປະເພດຟອມ</span><select class="in" id="f-kind">${Object.entries(FORM_KINDS).filter(([k]) => k !== 'year').map(([k, t]) => `<option value="${k}" ${F.kind === k ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
      <label class="f"><span>ລາຍການຂໍ້ (ໜຶ່ງແຖວ = ໜຶ່ງຂໍ້): ຫົວຂໍ້ | ຫົວໜ່ວຍ | ເປົ້າໝາຍ | ນ້ຳໜັກ</span><textarea class="in" id="f-items" rows="14">${esc(fmtItems(F.items))}</textarea></label>
      <p class="muted small">ນ້ຳໜັກລວມ: <b id="f-wsum">${wsumOf(F.items)}</b> (ຄວນເປັນ 100 ສຳລັບຟອມຄະແນນ). ຕົວຢ່າງ: <code>ການຮ່ວມມື: ຊ່ວຍເຫຼືອທີມ | % | ≥ 80% | 20</code></p>
      ${users.length ? `<p class="muted small">ກຳລັງໃຊ້ໂດຍ: ${users.map(esc).join(', ')}</p>` : ''}
      <button class="btn pri block" data-act="formSave" data-id="${esc(id)}">${ic('check')} ບັນທຶກຟອມ</button></div></fieldset>`;
  }
  function hrConfig() {
    const C = A.B.config, locked = A.B.rounds.some(r => r.status === 'eval');
    const lines = a => esc((a || []).join('\n'));
    const num = (k, i, v) => `<input class="in" type="number" min="0" max="100" data-c="${k}" data-ci="${i}" value="${v}" style="min-height:40px;padding:4px 6px" aria-label="${i}">`;
    let h = locked ? `<div class="alert">ກຳລັງປະເມີນຢູ່ — ແກ້ການຕັ້ງຄ່າບໍ່ໄດ້ຈົນກວ່າຈະປິດຮອບ</div>` : `<p class="muted small">ນ້ຳໜັກ 4 ດ້ານ ແລະ ສັດສ່ວນດ້ານ II ຕ້ອງລວມ = 100</p>`;
    h += `
    <fieldset id="cfg\" ${locked ? 'disabled' : ''} style="border:0;padding:0;margin:0">
      <div class="card"><label class="f"><span>ຊື່ບໍລິສັດ (ສະແດງໃນໃບພິມ)</span><input class="in" id="c-org" value="${esc(C.orgName || '')}"></label>
        <label class="f"><span>ຜູ້ປະເມີນເພື່ອນຮ່ວມງານ ຂັ້ນຕ່ຳຕໍ່ຄົນ (ຕ່ຳກວ່ານີ້ ບໍ່ນັບຄະແນນເພື່ອນ)</span><input class="in" id="c-pmin" type="number" min="1" max="${(A.B.pick || {}).max || 5}" value="${C.peerNeed || 5}"></label></div>`;
    for (const [k, g] of Object.entries(C.groups)) {
      h += `<details class="card" data-g="${k}"><summary><b>${esc(g.name)}</b> — ${g.w.join(' / ')}</summary>
        <div class="scroll"><table class="tbl"><tr><th>ດ້ານ I</th><th>II</th><th>III</th><th>IV</th></tr><tr>${g.w.map((v, i) => `<td>${num('w', i, v)}</td>`).join('')}</tr>
        <tr><th>ຫົວໜ້າ</th><th>ລູກນ້ອງ</th><th>ເພື່ອນ</th><th>ເສຍສະຫຼະ</th></tr><tr>${['sup', 'sub', 'peer', 'sac'].map(s => `<td>${num('sp', s, g.split[s])}</td>`).join('')}</tr></table></div>
        <label class="f"><span>ຊື່ດ້ານ II</span><input class="in" data-c="iiName" value="${esc(g.iiName)}"></label>
        <label class="f"><span>ລາຍການດ້ານ III (ລະບຽບວິໄນ) — ຫົວຂໍ້ | ຫົວໜ່ວຍ | ເປົ້າໝາຍ | ນ້ຳໜັກ</span><textarea class="in" data-c="iii" rows="7">${esc(fmtItems(g.iii))}</textarea></label>
        <label class="f"><span>ລາຍການດ້ານ IV — ຫົວຂໍ້ | ຫົວໜ່ວຍ | ເປົ້າໝາຍ | ນ້ຳໜັກ</span><textarea class="in" data-c="iv" rows="4">${esc(fmtItems(g.iv))}</textarea></label></details>`;
    }
    h += `<button class="btn pri block" data-act="cfgSave">ບັນທຶກການຕັ້ງຄ່າ</button></fieldset>`;
    return h;
  }
  function roleMembers(code) { return A.B.staff.filter(s => s.active !== false && (s.roles || []).includes(code)); }
  function hrRoles() {
    const R2 = A.B.roles, act = A.B.staff.filter(s => s.active !== false), none = act.filter(s => !(s.roles || []).length).length;
    const segs = R2.map(r => [r.name, roleMembers(r.code).length]).concat([['ພະນັກງານທົ່ວໄປ', none]]).filter(x => x[1]);
    const COL = ['var(--accent)', 'var(--teal)', '#1f2937', '#e7b416', '#7cbf3b', '#ef8a2f', '#6b7280'], tot = segs.reduce((a, b) => a + b[1], 0) || 1;
    let h = `<div class="card"><div class="card-h">${ic('users')}<h3>ການແບ່ງບົດບາດ</h3><span class="muted small">${act.length} ຄົນ</span></div>
      <div class="rbar" role="img" aria-label="${segs.map(x => esc(x[0]) + ' ' + x[1]).join(', ')}">${segs.map((x, i) => `<i style="flex:${x[1]};background:${COL[i % COL.length]}"></i>`).join('')}</div>
      <div class="legend" style="margin-top:8px">${segs.map((x, i) => `<span><i style="background:${COL[i % COL.length]}"></i>${esc(x[0])} <b>${x[1]}</b></span>`).join('')}</div></div>
      <div class="btns" style="margin-top:0;margin-bottom:12px"><a class="btn pri" href="#hr/roles/new">+ ສ້າງບົດບາດໃໝ່</a></div>`;
    h += `<div class="duties">${R2.map(r => {
      const m = roleMembers(r.code);
      return `<a class="card" href="#hr/roles/${esc(r.code)}"><div class="card-h">${ic('shield')}<h3>${esc(r.name)}</h3>${chip(r.code, r.code === 'ADMIN' ? 'teal' : 'grey')}</div>
        <div class="small" style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:8px">${r.perms.length ? r.perms.map(p => chip((PERM_T[p] || [p])[0])).join('') : '<span class="muted">ບໍ່ມີສິດໃນໜ້າ HR</span>'}</div>
        <div class="muted small">${m.length ? m.length + ' ຄົນ: ' + m.slice(0, 4).map(x => esc(x.name)).join(', ') + (m.length > 4 ? ' …' : '') : 'ຍັງບໍ່ມີໃຜ'}</div></a>`;
    }).join('')}</div>`;
    return h;
  }
  function hrRoleEdit(code) {
    const isNew = code === 'new', r = isNew ? { code: '', name: '', perms: [] } : A.B.roles.find(x => x.code === code);
    if (!r) return notFound();
    const locked = r.code === 'ADMIN';
    if (!A.rsel || A.rsel.code !== code) A.rsel = { code, list: isNew ? [] : roleMembers(r.code).map(s => s.code) };
    const q = (A.rq || '').toLowerCase();
    const people = A.B.staff.filter(s => s.active !== false && (!q || (s.name + ' ' + s.code + ' ' + s.dept).toLowerCase().includes(q)));
    return `<a class="back" href="#hr/roles">${ic('back')} ສິດ ແລະ ໜ້າທີ່</a><h2>${isNew ? 'ສ້າງບົດບາດໃໝ່' : esc(r.name)}</h2>
      <form class="card" id="rf" data-submit="roleSave">
        <div class="row"><label class="f grow"><span>ຊື່ບົດບາດ *</span><input class="in" name="name" value="${esc(r.name)}" required maxlength="60" ${locked ? 'readonly' : ''} placeholder="ເຊັ່ນ ຜູ້ຊ່ວຍ HR"></label>
        <label class="f" style="width:170px"><span>ລະຫັດ (ອັງກິດ) *</span><input class="in" name="code" value="${esc(r.code)}" required pattern="[A-Za-z0-9_]{2,20}" ${isNew ? '' : 'readonly'} autocapitalize="characters" placeholder="HRASSIST"></label></div>
        <div class="sec-h"><h3>ສິດ</h3>${locked ? chip('Admin ມີທຸກສິດສະເໝີ', 'teal') : ''}</div>
        ${Object.entries(PERM_T).map(([k, [t, d]]) => `<label class="check" style="align-items:flex-start;border-bottom:1px solid var(--line);padding:8px 0">
          <input type="checkbox" name="perm" value="${k}" ${r.perms.includes(k) || locked ? 'checked' : ''} ${locked ? 'disabled' : ''} style="margin-top:4px">
          <span><b>${t}</b><br><span class="muted small">${d}</span></span></label>`).join('')}
        <div class="sec-h" style="margin-top:16px"><h3 id="rmem-n">ຄົນທີ່ມີບົດບາດນີ້ (${A.rsel.list.length})</h3></div>
        ${can('staff') ? `<div id="rsel-bar">${selBar(A.rsel.list, 'rsel')}</div><input class="in" id="rq" placeholder="ຄົ້ນຫາຊື່ / ລະຫັດ / ພະແນກ" value="${esc(A.rq || '')}" style="margin-bottom:8px">
        <div style="max-height:320px;overflow-y:auto">${people.map(s => `<label class="check" style="border-bottom:1px solid var(--line)"><input type="checkbox" class="rmem" value="${esc(s.code)}" ${A.rsel.list.includes(s.code) ? 'checked' : ''}>
          <span class="grow">${esc(s.name)} <span class="muted small">${esc(s.code)} · ${esc(s.pos)} · ${esc(s.dept)}</span></span></label>`).join('')}</div>`
        : `<p class="muted small">ການເລືອກຄົນ ຕ້ອງມີສິດ "ຈັດການພະນັກງານ" ນຳ</p>`}
        <div class="btns">${isNew || locked ? '' : `<button type="button" class="btn bad" data-act="roleDel" data-code="${esc(r.code)}">ລຶບບົດບາດ</button>`}<button class="btn pri">ບັນທຶກ</button></div>
      </form>`;
  }
  function notFound() { return `<a class="back" href="#home">${ic('back')} ກັບຄືນ</a><div class="card"><p>ບໍ່ພົບໜ້ານີ້ ຫຼື ທ່ານບໍ່ມີສິດເບິ່ງ</p></div>`; }

  // ---------- render ----------
  let lastRoute = '';
  function render() {
    A.after = null;
    let html;
    if (!A.mode) html = vSetup();
    else if (!A.B) html = vLogin();
    else {
      chrome();
      const [r, ...p] = (location.hash.slice(1) || 'home').split('/').map(decodeURIComponent);
      document.body.classList.toggle('no-print', !can('results') && r !== 'hr');   // Ctrl+P ຂອງຜູ້ໃຊ້ທົ່ວໄປ ໄດ້ໃບເປົ່າ
      const R = { home: vHome, pick: vPick, p: vPerson, kpi: vKpi, form: vForm, res: p.length ? vRes : vResList, print: vPrint, hr: vHr };
      if (r !== 'hr' || p[1] !== 'kpi') A.kup = null;
      if (r !== 'hr' || p[0] !== 'forms') A.fdraft = null;
      if (r !== 'hr' || !['work', 'heads'].includes(p[0])) A.work = null;
      if (r !== 'pick') { A.pick = null; A.pq = ''; }
      if (r !== 'hr' || p[1] !== 'io') A.io = null;
      if (r !== 'hr' || p[0] !== 'roles' || !p[1]) { A.rsel = null; A.rq = ''; }
      // ຍັງບໍ່ມີ PIN (ເຂົ້າຄັ້ງທຳອິດ ຫຼື HR ລ້າງ PIN) → ຕ້ອງຕັ້ງ PIN ເອງກ່ອນ
      html = !A.B.me.hasPin ? vPin() : r === 'pin' ? vPin() : (R[r] || vHome)(...p);
    }
    $('#view').innerHTML = `<div class="wrap">${html}</div>`;
    if (location.hash !== lastRoute) { window.scrollTo(0, 0); lastRoute = location.hash; }
    if (A.after) A.after();
  }

  // ---------- actions ----------
  const ACT = {
    async setApi() {
      const url = $('#api-url').value.trim();
      if (!/^https:\/\/script\.google\.com\/.+\/exec$/.test(url)) return toast('ລິ້ງຕ້ອງເປັນ https://script.google.com/…/exec', 'err');
      try {
        const r = await (await fetch(url)).json();
        if (!r || r.app !== 'kpi') throw new Error();
      } catch (e) { return toast('ເຊື່ອມຕໍ່ບໍ່ໄດ້ — ກວດລິ້ງອີກຄັ້ງ', 'err'); }
      LSS('kpi_api', url); LSS('kpi_mode', 'live'); A.api = url; A.mode = 'live'; render();
    },
    resetMode() { LSS('kpi_mode', null); A.mode = null; A.B = null; render(); },
    demoLogin(el) { call('login', { code: el.dataset.code, pin: '1234' }).then(r => { if (r.ok) go('#home'); }); },
    async logout() { await call('logout', {}, { noRender: true }); LSS(tokKey(), null); A.B = null; location.hash = ''; render(); },
    demoReset() { if (!confirm('ລ້າງຂໍ້ມູນທົດລອງທັງໝົດ ແລະ ເລີ່ມໃໝ່?')) return; A.store.reset(); LSS(tokKey(), null); A.B = null; location.hash = ''; render(); },
    async kpiUpSave() {
      const rows = kupRows(), ok = rows.filter(x => !x.err), bad = rows.filter(x => x.err);
      if (!ok.length || !confirm(`ບັນທຶກ KPI ${ok.length} ຄົນ? (ຄົນທີ່ມີ KPI ແລ້ວ ຈະຖືກແທນທີ່)` + (bad.length ? `\n\n⚠️ ${bad.length} ໄຟລ໌ມີບັນຫາ ຈະບໍ່ຖືກບັນທຶກ:\n` + bad.map(x => x.file + ' — ' + x.err).join('\n') : ''))) return;
      const r = await call('kpiUpload', { list: ok.map(x => ({ emp: x.emp, items: x.items, ex: x.ex, file: x.file.replace(/\.xlsx$/i, '') })) }, { noRender: true });
      if (r.ok) { toast('ບັນທຶກ KPI ແລ້ວ ' + ok.length + ' ຄົນ' + (bad.length ? ' · ບໍ່ໄດ້ບັນທຶກ ' + bad.length + ' ໄຟລ໌' : ''), bad.length ? 'err' : 'ok'); A.kup = bad.length ? A.kup.filter(x => bad.some(b => b.file === x.file)) : null; } render();
    },
    setPct(el) { const i = $(`[data-p="${el.dataset.k}"]`); i.value = el.dataset.v; updLive(); },
    async formSubmit() {
      const c = collectForm(), miss = missing(c);
      $$('.qrow.miss').forEach(x => x.classList.remove('miss', 'nocm'));
      if (miss.length) {
        miss.forEach(s => { const el = $(s); if (el) el.classList.add('miss'); });
        $(miss[0]).scrollIntoView({ behavior: 'smooth', block: 'center' });
        return toast(`ຍັງຕອບບໍ່ຄົບ ${miss.length} ຂໍ້ (ໝາຍສີແດງ)`, 'err');
      }
      const noCm = cmMissing(c);
      if (noCm.length) {
        noCm.forEach(s => { const el = $(s); if (el) el.classList.add('miss', 'nocm'); });
        $(noCm[0]).scrollIntoView({ behavior: 'smooth', block: 'center' }); $(noCm[0] + ' [data-cm]').focus({ preventScroll: true });
        return toast(`ຍັງຂາດຄຳເຫັນ ${noCm.length} ຂໍ້ (ໝາຍສີແດງ)`, 'err');
      }
      if (!confirm('ສົ່ງຟອມນີ້? ສົ່ງແລ້ວຈະແກ້ໄຂບໍ່ໄດ້.')) return;
      const ans = Object.assign({}, c.ans); if (ans.sac) ans.sac = ans.sac[0]; if (ans.sup) ans.sup = ans.sup[0];
      const r = await call('answerSubmit', { form: c.n, emp: c.e.code, fid: c.fid, ans }, { noRender: true });
      if (r.ok) { LSS(draftKey(c.n, c.e.code, c.fid), null); toast('ສົ່ງແລ້ວ ຂອບໃຈ!', 'ok'); go(backTo(c.e.code)); } else render();
    },
    async answersPurge() { if (!confirm('ລຶບຄຳຕອບເກົ່າທີ່ບໍ່ກ່ຽວຂ້ອງອອກຖາວອນ? (ບໍ່ກະທົບຄະແນນ)')) return; const r = await call('answersPurge', {}, { noRender: true }); if (r.ok) toast('ລ້າງແລ້ວ', 'ok'); render(); },
    peerAvg(el) { $('#peerv').value = el.dataset.v; },
    peerFill(el) { A.pvd[el.dataset.emp] = el.dataset.v; render(); },
    peerFilter(el) { A.pvf = el.dataset.v; render(); },
    peerSave(el) { return savePeer(el.dataset.emp, $('#peerv').value); },
    print() { window.print(); },
    async reopen(el) { if (confirm('ເປີດຟອມນີ້ຄືນ ໃຫ້ຜູ້ປະເມີນແກ້ໄຂ ແລະ ສົ່ງໃໝ່?')) await call('answerReopen', { id: el.dataset.id }); },
    async pinsGen() {
      const list = A.B.staff.filter(s => s.active !== false && !s.hasPin).map(s => {
        const n = new Uint32Array(1); crypto.getRandomValues(n); return { code: s.code, pin: String(100000 + (n[0] % 900000)) };
      });
      if (!confirm(`ສ້າງ PIN 6 ຕົວເລກ ໃຫ້ ${list.length} ຄົນ?`)) return;
      const r = await call('setPin', { list }, { noRender: true });
      if (r.ok) A.pins = list;
      render();
    },
    async roundReset() {
      if (!confirm('ລຶບການມອບໝາຍ, ຄະແນນ ແລະ KPI ລາຍຄົນ ຂອງຮອບນີ້ທັງໝົດ? ກູ້ຄືນບໍ່ໄດ້.')) return;
      const r = await call('roundReset', { confirm: $('#rr-name').value, forms: $('#rr-forms').checked }, { noRender: true });
      if (r.ok) toast('ລຶບແລ້ວ — ເລີ່ມອັບໂຫລດ KPI ແລະ ມອບໝາຍໃໝ່ໄດ້', 'ok');
      render();
    },
    async pinClear(el) {
      if (!confirm(`ລ້າງ PIN ຂອງ ${nm(el.dataset.code)}? ຄົນນີ້ຈະອອກຈາກລະບົບ ແລະ ຕັ້ງ PIN ເອງ ຕອນເຂົ້າຄັ້ງໜ້າ.`)) return;
      const r = await call('setPin', { code: el.dataset.code, clear: true }, { noRender: true });
      if (r.ok) toast('ລ້າງ PIN ແລ້ວ', 'ok');
      render();
    },
    pinsCsv() { dlCsv('pin.csv', [['ລະຫັດ', 'ຊື່', 'PIN']].concat(A.pins.map(p => [p.code, nm(p.code), p.pin]))); },
    pinsDone() { if (confirm('ປິດລາຍການ PIN? ຈະບໍ່ສະແດງອີກ.')) { A.pins = null; render(); } },
    impParse() {
      const rows = parseImport($('#imp-text').value);
      if (!rows.length) return toast('ບໍ່ພົບຂໍ້ມູນ', 'err');
      A.imp = rows; const t = $('#imp-text').value; render(); $('#imp-text').value = t;
    },
    async impGo() {
      const r = await call('staffImport', { rows: A.imp.map(x => Object.assign({}, x, { roles: x.roles })) }, { noRender: true });
      if (r.ok) { toast(`ນຳເຂົ້າແລ້ວ ${A.imp.length} ຄົນ`, 'ok'); A.imp = null; go('#hr/staff'); } else render();
    },
    sumCsv() {   // ສະຫຼຸບຝ່າຍ: ແຖວຝ່າຍ (ລວມ) ຕາມດ້ວຍແຖວພະແນກ
      const row = (d, p, x) => [d, p, x.n, x.done, x.avg == null ? '' : f1d(x.avg), x.avg == null ? '' : grade(x.avg)].concat(x.dist);
      const out = [['ຝ່າຍ', 'ພະແນກ', 'ຄົນ', 'ປະເມີນຄົບ', 'ສະເລ່ຍ %', 'ລະດັບ'].concat(GR)];
      for (const [d, L] of groupBy(A.B.results, divOf)) { out.push(row(d, '(ທັງຝ່າຍ)', sumOf(L))); for (const [p, M] of groupBy(L, q => q.dept)) out.push(row(d, p, sumOf(M))); }
      dlCsv('ສະຫຼຸບຝ່າຍ_' + A.B.round.name + '.csv', out);
    },
    selDrop(el) {
      const c = el.dataset.c, w = el.dataset.w;
      if (w === 'rsel') {
        const l = A.rsel.list; if (l.includes(c)) l.splice(l.indexOf(c), 1);
        const box = document.querySelector('.rmem[value="' + CSS.escape(c) + '"]'); if (box) box.checked = false;
        const h3 = $('#rmem-n'); if (h3) h3.textContent = `ຄົນທີ່ມີບົດບາດນີ້ (${l.length})`;
        $('#rsel-bar').innerHTML = selBar(l, 'rsel');
        return;
      }
      if (w === 'pick') { A.pick = A.pick.filter(x => x !== c); return render(); }
      A.work[w] = A.work[w].filter(x => x !== c); render();
    },
    async pickSave() {
      const r = await call('pickSet', { emps: A.pick || [] });
      if (r.ok) { toast('ບັນທຶກແລ້ວ', 'ok'); A.pick = null; go('#home'); }
    },
    resCsv() {
      const g = c => (G(c) || {}).name || c, f1d = x => (x == null ? '' : (Math.round(x * 10) / 10).toFixed(1));
      dlCsv(`kpi_${A.B.round.name}.csv`, [['ລະຫັດ', 'ຊື່', 'ພະແນກ', 'ກຸ່ມ', 'ດ້ານ I', 'ດ້ານ II', 'ດ້ານ III', 'ດ້ານ IV', 'ລວມ %', 'ລະດັບ', 'ປະຈຳປີ (1–5)', 'ຜົນປະຈຳປີ', 'ເພື່ອນຮ່ວມງານ %']]
        .concat(A.B.results.map(r => [r.emp, r.name, r.dept, g(r.group), f1d(r.I), f1d(r.II), f1d(r.III), f1d(r.IV), f1d(r.total), r.grade || (r.yearOnly ? '—' : 'ບໍ່ຄົບ'), (r.year || []).map(y => yTot(r, y).avg.toFixed(2)).join(' / '), (r.year || []).map(y => yearLv(yTot(r, y).avg)).join(' / '), f1d(peerVal(r))])));
    },
    async roundMove(el) { if (confirm(el.dataset.t + '?')) await call('roundStatus', { id: el.dataset.id, status: el.dataset.s }); },
    async roundSel(el) { A.roundSel = el.dataset.id || null; await call('boot'); },
    easyGroup(el) {
      const W = A.work, ps = A.B.staff.filter(s => s.active !== false && s.group === el.dataset.g).map(s => s.code), full = ps.every(c => W.emps.includes(c));
      W.emps = full ? W.emps.filter(c => !ps.includes(c)) : [...new Set(W.emps.concat(ps))]; render();
    },
    easyClear(el) { A.work[el.dataset.w] = el.dataset.w === 'pf' ? {} : []; render(); },
    async easySave() {
      const W = A.work;
      const fidsOf = c => (W.per ? (W.pf || {})[c] || [] : W.fids);
      const repl = W.remove ? [] : (A.B.hr.evals || []).filter(p => (p.form === 1 || p.form === 5) && W.emps.includes(p.emp) && fidsOf(p.emp).some(i => (p.form === 1 ? i.startsWith('overall') : i === p.fid)) && !W.raters.includes(p.by));
      if (repl.length && !confirm('ປ່ຽນຜູ້ປະເມີນ:\n' + repl.map(p => `${nm(p.emp)} (${pairFile(p.emp, p.fid)}): ${nm(p.by)} → ${W.raters.map(nm).join(', ')}`).join('\n'))) return;
      const r = await call('evalAdd', W.per ? { raters: W.raters, remove: W.remove, plan: W.emps.map(emp => ({ emp, fids: fidsOf(emp) })).filter(x => x.fids.length) }
        : { emps: W.emps, fids: W.fids, raters: W.raters, remove: W.remove }, { noRender: true });
      if (r.ok) { toast(W.remove ? 'ເອົາອອກແລ້ວ' : 'ບັນທຶກແລ້ວ', 'ok'); A.work = null; go(W.back || '#hr/work'); } else render();
    },
    ioExport() {
      const H = A.B.hr, rows = [IO_HEAD].concat(H.evals.map(p => [p.emp, (S(p.emp) || {}).name || '', p.by, (S(p.by) || {}).name || '', fidName(p.fid)]));
      dlCsv('ການມອບໝາຍ_' + (A.B.round ? A.B.round.name : '') + '.csv', rows);
    },
    ioTemplate() {
      const e = A.B.staff.find(s => G(s.group)), g = e ? G(e.group) : null, f = g && A.B.config.forms.find(x => x.id === (g.fs || {}).sup);
      dlCsv('ຕົວຢ່າງ_ການມອບໝາຍ.csv', [IO_HEAD, e ? [e.code, e.name, '', '', g.file || (f ? f.name : '')] : ['', '', '', '', '']]);
    },
    ioCodes() { dlCsv('ລາຍຊື່_ລະຫັດ.csv', [['ລະຫັດ', 'ຊື່', 'ພະແນກ', 'ຕຳແໜ່ງ', 'ກຸ່ມ KPI']].concat(A.B.staff.filter(s => s.active !== false).map(s => [s.code, s.name, s.dept, s.pos, G(s.group) ? G(s.group).name : '']))); },
    ioCheck() {
      const IO = A.io || (A.io = {}); IO.text = $('#io-text').value;
      IO.checked = ioRows(parseCsv(IO.text)).map(ioCheck); IO.name = 'ຂໍ້ມູນທີ່ວາງ';
      if (!IO.checked.length) toast('ບໍ່ພົບແຖວຂໍ້ມູນ', 'err');
      render();
    },
    async ioApply() {
      const IO = A.io, okRows = IO.checked.filter(x => !x.err);
      if (!okRows.length) return;
      if (!confirm(`ນຳເຂົ້າ ${okRows.length} ແຖວ${IO.replace ? ' (ແທນທີ່ຂອງເກົ່າ)' : ''}?`)) return;
      const r = await call('evalImport', { rows: okRows.map(x => ({ emp: x.emp, by: x.by, fid: x.fid })), replace: !!IO.replace }, { noRender: true });
      if (r.ok) { toast('ນຳເຂົ້າແລ້ວ ' + okRows.length + ' ແຖວ', 'ok'); A.io = null; go('#hr/work'); } else render();
    },
    async workSave() {
      const W = A.work;
      const r = await call('workHead', { head: W.who, emps: W.sel }, { noRender: true });
      if (r.ok) { toast('ບັນທຶກແລ້ວ', 'ok'); go('#hr/staff'); } else render();
    },
    async formSave(el) {
      const id = el.dataset.id, C = JSON.parse(JSON.stringify(A.B.config));
      const row = { id: id === 'new' ? 'f' + Date.now().toString(36) : id, name: $('#f-name').value.trim(), kind: $('#f-kind').value, items: parseItems($('#f-items').value) };
      const i = C.forms.findIndex(f => f.id === id);
      if (i >= 0) C.forms[i] = row; else C.forms.push(row);
      const errs = validateConfig(C);
      if (errs.length) return toast(errs.join('\n'), 'err');
      const r = await call('configSave', { config: { forms: C.forms } }, { noRender: true });
      if (r.ok) { toast('ບັນທຶກຟອມແລ້ວ', 'ok'); go('#hr/forms'); } else render();
    },
    wpAdd(el) {   // + ຈາກແຖບຂ້າງ: ເປີດມອບໝາຍແບບງ່າຍ ເລືອກຜູ້ປະເມີນ (ແລະ ຄົນ) ໄວ້ໃຫ້ → ເຫຼືອແຕ່ຕິກຟອມ
      const { by, emp } = el.dataset;
      A.work = { mode: 'easy', emps: emp ? [emp] : [], fids: [], raters: [by], q1: '', q3: '', remove: false, back: '#hr/map' };
      go('#hr/work/easy');
      setTimeout(() => { const s = document.querySelectorAll('.snum')[emp ? 2 : 1]; if (s) s.scrollIntoView({ block: 'start' }); }, 60);
    },
    async evalDelEmp(el) {   // ລຶບຄົນນີ້ອອກຈາກລາຍການຂອງຜູ້ປະເມີນ (ທຸກຟອມ)
      const { emp, by } = el.dataset, L = A.B.hr.evals.filter(p => p.emp === emp && p.by === by);
      const sent = (A.B.hr.answers || []).some(a => a.emp === emp && a.by === by && a.status === 'sub');
      if (!confirm(`ລຶບ: ${nm(by)} ບໍ່ຕ້ອງປະເມີນ ${nm(emp)} (${L.length} ຟອມ)?` + (sent ? '\n\n⚠️ ສົ່ງຟອມແລ້ວ — ລຶບແລ້ວ ຄະແນນທີ່ສົ່ງມາຈະບໍ່ຖືກນັບ.' : ''))) return;
      const r = await call('evalAdd', { emps: [emp], fids: [...new Set(L.map(p => (p.form === 1 ? 'overall' : p.fid)))], raters: [by], remove: true });
      if (r.ok) toast('ລຶບແລ້ວ', 'ok');
    },
    async evalDel(el) {   // ລຶບ 1 ຄູ່ (ຜູ້ປະເມີນ × ຟອມ) ຂອງຄົນນີ້ — ໃຊ້ evalAdd remove ທີ່ມີຢູ່ແລ້ວ
      const { emp, by, fid } = el.dataset, form = Number(el.dataset.form);
      // shortcut: answers ບໍ່ມີລະຫັດຟອມ → ກວດແຕ່ປະເພດຟອມ, ອາດເຕືອນເກີນ ຖ້າຜູ້ປະເມີນຄົນນີ້ມີຫຼາຍຟອມປະເພດດຽວກັນ
      const sent = ((A.B.hr || {}).answers || []).some(a => a.emp === emp && a.by === by && a.form === form && a.status === 'sub');
      const msg = `ລຶບ: ${nm(by)} ປະເມີນ ${nm(emp)} ດ້ວຍຟອມ "${pairFile(emp, fid)}"?` + (sent ? '\n\n⚠️ ຄົນນີ້ສົ່ງຟອມແລ້ວ — ລຶບແລ້ວ ຄະແນນທີ່ສົ່ງມາຈະບໍ່ຖືກນັບ.' : '');
      if (!confirm(msg)) return;
      const r = await call('evalAdd', { emps: [emp], fids: [form === 1 ? 'overall' : fid], raters: [by], remove: true });
      if (r.ok) toast('ລຶບແລ້ວ', 'ok');
    },
    async formDel(el) {
      const f = A.B.config.forms.find(x => x.id === el.dataset.id), u = formUsers(el.dataset.id);
      if (u.length) return toast('ຟອມນີ້ກຳລັງຖືກໃຊ້ໂດຍ ' + u.join(', ') + ' — ປ່ຽນໄປເລືອກຟອມອື່ນກ່ອນ', 'err');
      if (!confirm(`ລຶບຟອມ "${f.name}"?`)) return;
      const r = await call('configSave', { config: { forms: A.B.config.forms.filter(x => x.id !== el.dataset.id) } });
      if (r.ok) toast('ລຶບແລ້ວ', 'ok');
    },
    async fsSave() {
      const groups = {};
      for (const d of $$('#fsel details[data-gk]')) {
        const fs = {}; $$('input[type=radio]:checked', d).forEach(r => { fs[r.name.split('-').pop()] = r.value; });
        groups[d.dataset.gk] = { fs };
      }
      const r = await call('configSave', { config: { groups } });
      if (r.ok) toast('ບັນທຶກແລ້ວ', 'ok');
    },
    async cfgSave() {
      const C = JSON.parse(JSON.stringify(A.B.config)), lines = v => v.split('\n').map(x => x.trim()).filter(Boolean);
      C.orgName = $('#c-org').value; C.peerNeed = Number($('#c-pmin').value) || 5;
      for (const d of $$('#cfg details[data-g]')) {
        const g = C.groups[d.dataset.g];
        $$('[data-c="w"]', d).forEach(i => { g.w[Number(i.dataset.ci)] = Number(i.value); });
        $$('[data-c="sp"]', d).forEach(i => { g.split[i.dataset.ci] = Number(i.value); });
        g.iiName = $('[data-c="iiName"]', d).value; g.iii = parseItems($('[data-c="iii"]', d).value); g.iv = parseItems($('[data-c="iv"]', d).value);
      }
      const errs = validateConfig(C);
      if (errs.length) return toast(errs.join('\n'), 'err');
      const r = await call('configSave', { config: C });
      if (r.ok) toast('ບັນທຶກແລ້ວ', 'ok');
    }
  };
  ACT.roleDel = async el => {
    if (!confirm('ລຶບບົດບາດນີ້?')) return;
    const r = await call('roleDelete', { code: el.dataset.code }, { noRender: true });
    if (r.ok) { toast('ລຶບແລ້ວ', 'ok'); A.rsel = null; go('#hr/roles'); } else render();
  };
  const SUBMIT = {
    peerRow(f) { return savePeer(f.dataset.emp, $('.in', f).value); },
    // ໃສ່ແຕ່ລະຫັດກ່ອນ. ຖ້າບັນຊີນັ້ນມີ PIN (HR/ປະທານ/ຜູ້ທີ່ HR ຕັ້ງ PIN ໃຫ້) ຈຶ່ງສະແດງຊ່ອງ PIN
    login() {
      // ສົ່ງ PIN ສະເພາະເມື່ອຊ່ອງ PIN ສະແດງແລ້ວ: browser ອາດ autofill PIN ເກົ່າ ໃສ່ຊ່ອງທີ່ເຊື່ອງໄວ້ → "PIN ບໍ່ຖືກ" ໂດຍບໍ່ເຫັນຊ່ອງ
      call('login', { code: $('#lg-code').value, pin: $('#lg-pin-box').hidden ? '' : $('#lg-pin').value }, { noRender: true }).then(r => {
        if (r.ok) return go('#home');
        if (/ບັນຊີນີ້ມີ PIN|ບັນຊີນີ້ຕ້ອງມີ PIN/.test(r.err || '')) { const b = $('#lg-pin-box'); if (b) { b.hidden = false; if (/ມີ PIN —/.test(r.err)) $('#lg-pin').focus(); } }
      });
    },
    async staffSave(form) {
      const fd = new FormData(form), row = {};
      for (const k of ['code', 'name', 'pos', 'dept', 'div', 'group', 'sup']) row[k] = String(fd.get(k) || '');
      row.roles = can('roles') ? fd.getAll('role') : ((S(row.code) || {}).roles || []); row.active = fd.get('active') === 'on';
      const r = await call('staffSave', { row }, { noRender: true });
      if (r.ok) { toast('ບັນທຶກແລ້ວ', 'ok'); go('#hr/staff'); } else render();
    },
    async myPin() {
      const p = $('#pin-new').value;
      if (p !== $('#pin-new2').value) return toast('PIN ໃໝ່ ທັງສອງຊ່ອງບໍ່ຄືກັນ', 'bad');
      const r = await call('myPin', { old: ($('#pin-old') || {}).value || '', pin: p }, { noRender: true });
      if (r.ok) { toast('ບັນທຶກ PIN ແລ້ວ', 'ok'); go('#home'); } else render();
    },
    async setPin() {
      const code = location.hash.split('/')[2], pin = $('#newpin').value;
      const r = await call('setPin', { code: decodeURIComponent(code), pin }, { noRender: true });
      if (r.ok) toast('ຕັ້ງ PIN ແລ້ວ', 'ok');
      render();
    },
    async roleSave(form) {
      const fd = new FormData(form), code = String(fd.get('code') || '').trim().toUpperCase();
      const was = roleMembers(code).map(s => s.code), want = A.rsel ? A.rsel.list : was;
      if (code !== 'ADMIN') {
        const r = await call('roleSave', { role: { code, name: fd.get('name'), perms: fd.getAll('perm') } }, { noRender: true });
        if (!r.ok) return render();
      }
      const changed = A.B.staff.filter(s => was.includes(s.code) !== want.includes(s.code)).map(s => {
        const roles = (s.roles || []).filter(x => x !== code).concat(want.includes(s.code) ? [code] : []);
        return { code: s.code, name: s.name, dept: s.dept, div: s.div, pos: s.pos, group: s.group, sup: s.sup, roles, active: s.active };
      });
      if (changed.length && can('staff')) {
        const r2 = await call('staffImport', { rows: changed }, { noRender: true });
        if (!r2.ok) return render();
      }
      toast('ບັນທຶກແລ້ວ — ມີຜົນທັນທີ', 'ok'); A.rsel = null; go('#hr/roles');
    },
    async roundCreate() {
      const r = await call('roundCreate', { name: $('#rn').value, copyKpi: $('#rcopy').checked }, { noRender: true });
      A.roundSel = null;
      if (r.ok) toast('ສ້າງຮອບແລ້ວ', 'ok');
      render();
    }
  };
  function dlCsv(name, rows) {
    const csv = '﻿' + rows.map(r => r.map(v => { v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(',')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
  }

  async function pickXlsx(t) {
    const file = t.files[0]; t.value = '';
    if (!file) return;
    try {
      const items = await readXlsx(file);
      if (!items.length) return toast('ບໍ່ພົບລາຍການຂໍ້ໃນໄຟລ໌ນີ້', 'err');
      const nm = file.name.replace(/\.(xlsx|docx)+/gi, '').replace(/\.+$/, '');
      A.fdraft = { id: 'new', name: nm, kind: /ທີມ/.test(nm) ? 'team' : /ເພື່ອນ/.test(nm) ? 'peer' : 'sup', items };
      toast(`ອ່ານໄດ້ ${items.length} ຂໍ້ — ກວດຊື່/ປະເພດ ແລ້ວກົດ "ບັນທຶກຟອມ"`, 'ok');
      go('#hr/forms/new');
    } catch (x) { toast('ອ່ານໄຟລ໌ບໍ່ໄດ້ — ຕ້ອງເປັນໄຟລ໌ Excel (.xlsx) ທີ່ມີຖັນ ຕົວຊີ້ວັດ ແລະ ນ້ຳໜັກ', 'err'); }
  }

  document.addEventListener('click', e => {
    const go2 = e.target.closest('[data-go]');
    if (go2 && !e.target.closest('a,button')) return go(go2.dataset.go);
    const el = e.target.closest('[data-act]');
    if (!el || el.disabled) return;
    e.preventDefault();
    ACT[el.dataset.act](el, e);
  });
  document.addEventListener('toggle', e => {   // ຈື່ວ່າເປີດຜູ້ປະເມີນຄົນໃດໄວ້ ບໍ່ໃຫ້ຫຸບເມື່ອລຶບ/ວາດໃໝ່
    const d = e.target;
    if (d.classList && d.classList.contains('wp-r') && d.dataset.by && !A.wpq) A.wpOpen[d.open ? 'add' : 'delete'](d.dataset.by);
  }, true);
  document.addEventListener('submit', e => {
    const f = e.target.closest('[data-submit]');
    if (!f) return;
    e.preventDefault(); SUBMIT[f.dataset.submit](f);
  });
  document.addEventListener('input', e => {
    const t = e.target;
    if (t.closest('#fm')) updLive();
    else if (t.id === 'e-q1' || t.id === 'e-q3') { A.work[t.id === 'e-q1' ? 'q1' : 'q3'] = t.value; render(); const q = $('#' + t.id); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
    else if (t.id === 'w-q') { A.work.q = t.value; render(); const q = $('#w-q'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
    else if (t.id === 'f-items') { const s = $('#f-wsum'); if (s) s.textContent = wsumOf(parseItems(t.value).map(i => ({ w: i.w }))); }
    else if (t.id === 'pq') { A.pq = t.value; render(); const q = $('#pq'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
    else if (t.id === 'rq') { A.rq = t.value; render(); const q = $('#rq'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
    else if (t.id === 'wp-q') { A.wpq = t.value; render(); const q = $('#wp-q'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
    else if (t.id === 'pv-q') { A.pvq = t.value; render(); const q = $('#pv-q'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
    else if (t.closest('.pv-row')) { const w = t.closest('.pv-row'); A.pvd[w.dataset.emp] = t.value; $('.pv-i .btn', w).classList.toggle('pri', t.value !== t.dataset.sv); }
    else if (t.id === 'hr-q') { A.hrQ = t.value; render(); const q = $('#hr-q'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
  });
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.closest('#fm')) updLive();
    else if (t.id === 'hr-dept') { A.hrDept = t.value; render(); }
    else if (t.id === 'hr-todo') { A.hrTodo = t.checked; render(); }
    else if (t.id === 'f-xlsx') pickXlsx(t);
    else if (t.id === 'io-file') {
      const f = t.files[0]; t.value = '';
      if (f) ioLoad(f).then(({ rows, name }) => { const IO = A.io || (A.io = {}); IO.checked = ioRows(rows).map(ioCheck); IO.name = name; IO.text = ''; if (!IO.checked.length) toast('ບໍ່ພົບແຖວຂໍ້ມູນ ໃນໄຟລ໌ນີ້', 'err'); render(); })
        .catch(() => toast('ອ່ານໄຟລ໌ບໍ່ໄດ້ — ໃຊ້ .xlsx ຫຼື .csv', 'err'));
    }
    else if (t.id === 'io-replace') A.io.replace = t.checked;
    else if (t.id === 'kup-file') { const fs = [...t.files]; t.value = ''; kupLoad(fs); }
    else if (t.classList.contains('kup-emp')) { A.kup[Number(t.dataset.i)].emp = t.value; render(); }
    else if (t.id === 'w-who') { Object.assign(A.work, { who: t.value, q: '' }, t.value ? workInit(t.value) : { sel: [] }); render(); }
    else if (t.classList.contains('w-c')) {
      const l = A.work.sel;
      if (t.checked) { if (!l.includes(t.value)) l.push(t.value); } else l.splice(l.indexOf(t.value), 1);
      render();
    }
    else if (t.classList.contains('e-pk')) {   // ໄຟລ໌ KPI ຂອງຄົນ: ເລືອກ/ເອົາຄົນອອກ ພ້ອມໄຟລ໌ KPI ຂອງກຸ່ມ
      const W = A.work, c = t.value, k = t.dataset.g, f = 'overall:' + k;
      if (t.checked) { if (!W.emps.includes(c)) W.emps.push(c); if (!W.fids.includes(f)) W.fids.push(f); }
      else {
        W.emps = W.emps.filter(x => x !== c);
        if (!W.emps.some(x => (S(x) || {}).group === k)) W.fids = W.fids.filter(x => x !== f);   // ບໍ່ເຫຼືອຄົນໃນກຸ່ມ → ເອົາໄຟລ໌ກຸ່ມອອກ ບໍ່ໃຫ້ຍ້າຍຄົນອື່ນ
      }
      render();
    }
    else if (t.classList.contains('e-emp') || t.classList.contains('e-rater') || t.classList.contains('e-fid')) {
      const l = A.work[t.classList.contains('e-emp') ? 'emps' : t.classList.contains('e-rater') ? 'raters' : 'fids'];
      if (t.checked) { if (!l.includes(t.value)) l.push(t.value); } else l.splice(l.indexOf(t.value), 1);
      render();
    }
    else if (t.classList.contains('pk')) {
      if (t.checked) { if (!A.pick.includes(t.value)) A.pick.push(t.value); } else A.pick = A.pick.filter(x => x !== t.value);
      render();
    }
    else if (t.id === 'e-remove') { A.work.remove = t.checked; render(); }
    else if (t.id === 'e-per') {   // ເປີດໂໝດແຍກ: ເອົາຟອມທີ່ຕິກໄວ້ແລ້ວ ໃສ່ໃຫ້ທຸກຄົນເປັນຈຸດເລີ່ມ
      const W = A.work; W.per = t.checked;
      if (W.per) { W.pf = {}; for (const c of W.emps) W.pf[c] = W.fids.filter(i => !i.startsWith('overall:') || i === 'overall:' + (S(c) || {}).group); }
      render();
    }
    else if (t.classList.contains('e-pf')) {
      const W = A.work, c = t.dataset.emp, L = W.pf[c] || (W.pf[c] = []);
      if (t.checked) { if (!L.includes(t.value)) L.push(t.value); } else W.pf[c] = L.filter(x => x !== t.value);
      render();
    }
    else if (t.classList.contains('rmem')) {
      const l = A.rsel.list;
      if (t.checked) { if (!l.includes(t.value)) l.push(t.value); } else l.splice(l.indexOf(t.value), 1);
      const h3 = $('#rmem-n'); if (h3) h3.textContent = `ຄົນທີ່ມີບົດບາດນີ້ (${l.length})`;
      const b = $('#rsel-bar'); if (b) b.innerHTML = selBar(l, 'rsel');   // ບໍ່ render ໃໝ່: ຮັກສາສິດທີ່ຕິກໄວ້ ແລະ ຕຳແໜ່ງເລື່ອນ
    }
    else if (t.id === 'demo-who') {
      const code = t.value;
      call('logout', {}, { noRender: true }).then(() => call('login', { code, pin: '1234' })).then(r => { if (r.ok) go('#home'); });
    }
  });
  window.addEventListener('hashchange', () => { render(); refresh(); });
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('focus', refresh);

  // ---------- start ----------
  const qApi = new URLSearchParams(location.search).get('api');
  if (qApi && /^https:\/\/script\.google\.com\/.+\/exec$/.test(qApi)) {
    LSS('kpi_api', qApi); LSS('kpi_mode', 'live'); A.api = qApi; A.mode = 'live';
    history.replaceState(null, '', location.pathname + location.hash);
  }
  if (new URLSearchParams(location.search).get('demo') === '1') {   // ໂໝດທົດລອງ ເປີດໄດ້ສະເພາະ ?demo=1 (ສຳລັບທົດສອບ)
    LSS('kpi_mode', 'demo'); A.mode = 'demo';
    history.replaceState(null, '', location.pathname + location.hash);
  } else if (A.mode === 'demo') {
    A.mode = A.api ? 'live' : null; LSS('kpi_mode', A.mode);
  }
  if (!A.mode && DEFAULT_API) { LSS('kpi_api', DEFAULT_API); LSS('kpi_mode', 'live'); A.api = DEFAULT_API; A.mode = 'live'; }   // ລິ້ງເວັບທຳມະດາ = ເຊື່ອມລະບົບຈິງເລີຍ
  if (A.mode === 'demo') A.store = makeDemoStore();
  if (A.mode && LSG(tokKey())) call('boot'); else render();
})();
