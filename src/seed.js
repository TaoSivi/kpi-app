// ຂໍ້ມູນຕົວຢ່າງ ສຳລັບໂໝດທົດລອງ ແລະ tests (ຊື່ສົມມຸດ, PIN ທຸກຄົນ = 1234)
function seedDb(hash) {
  const S = (code, name, dept, pos, group, sup, roles) =>
    ({ code, name, dept, div: 'ຝ່າຍບໍລິຫານ', pos, group, sup, appr: '', roles: roles || [], active: true, pin: hash('1234'), fails: 0, lockUntil: 0 });
  const staff = [
    S('P01', 'ທ່ານ ສົມສັກ ພັນທະວົງ', 'ຄະນະບໍລິຫານ', 'ປະທານກຳມະການບໍລິຫານ', '', '', ['PRESIDENT']),
    S('D01', 'ທ່ານ ບຸນມີ ແກ້ວມະນີ', 'ຄະນະບໍລິຫານ', 'ຜູ້ອຳນວຍການຝ່າຍ', '', 'P01'),
    S('HD1', 'ທ່ານ ວັນນະ ສີສຸວັນ', 'ບຸກຄະລາກອນ', 'ຫົວໜ້າພະແນກ', 'HEAD_DEPT', 'D01'),
    S('HD2', 'ທ່ານ ນາງ ມະນີວັນ ອິນທະວົງ', 'ບັນຊີ-ການເງິນ', 'ຫົວໜ້າພະແນກ', 'HEAD_DEPT', 'D01'),
    S('H01', 'ນາງ ສຸດາ ພົມມະຈັນ', 'ບຸກຄະລາກອນ', 'ວິຊາການ HR', 'SPEC', 'HD1', ['HR']),
    S('HS1', 'ທ້າວ ແສງອາລຸນ ໄຊຍະວົງ', 'ບັນຊີ-ການເງິນ', 'ຫົວໜ້າຂະແໜງບັນຊີ', 'HEAD_SEC', 'HD2'),
    S('S01', 'ນາງ ພອນທິບ ຈັນທະລາ', 'ບັນຊີ-ການເງິນ', 'ວິຊາການບັນຊີ', 'SPEC', 'HS1'),
    S('S02', 'ທ້າວ ອານຸສອນ ວົງສາ', 'ບັນຊີ-ການເງິນ', 'ວິຊາການບັນຊີ', 'SPEC', 'HS1'),
    S('S03', 'ນາງ ດາລາວັນ ສີຫາລາດ', 'ບັນຊີ-ການເງິນ', 'ວິຊາການຂັ້ນສູງ', 'SENIOR', 'HD2'),
    S('V01', 'ທ້າວ ຄຳຫຼ້າ ບຸບຜາ', 'ບຸກຄະລາກອນ', 'ພະນັກງານຂັບລົດ', 'SERVICE', 'HD1'),
    S('V02', 'ນາງ ບົວໄລ ສີວົງ', 'ບຸກຄະລາກອນ', 'ພະນັກງານທຳຄວາມສະອາດ', 'SERVICE', 'HD1'),
    S('A01', 'ທ້າວ ສົມພອນ ແສງຈັນ', 'ກວດສອບພາຍໃນ', 'ຜູ້ກວດສອບ', 'AUDIT', 'D01'),
    S('X01', 'ນາງ ນິດຕະຍາ ພົມມະລາດ', 'ກອງເລຂາ', 'ເລຂາ', 'SECRET', 'D01')
  ];
  // ການມອບໝາຍຕົວຢ່າງ (ແທນ HR): ຫົວໜ້າໂດຍກົງ → ໄຟລ໌ KPI + ຟອມຫົວໜ້າສາຍງານ; ລູກນ້ອງ → ຟອມທີມ (ກຸ່ມຫົວໜ້າ)
  const G = (typeof DEFAULT_CONFIG !== 'undefined' ? DEFAULT_CONFIG : require('./scoring.js').DEFAULT_CONFIG).groups, peers = [];
  for (const e of staff) {
    const g = G[e.group]; if (!g || !e.sup) continue;
    peers.push({ round: 'R2026', emp: e.code, by: e.sup, form: 1, fid: 'overall:' + e.group });
    if (g.fs.sup) peers.push({ round: 'R2026', emp: e.code, by: e.sup, form: 2, fid: g.fs.sup });
    if (g.split.sub > 0 && g.fs.team) for (const s of staff.filter(s => s.sup === e.code)) peers.push({ round: 'R2026', emp: e.code, by: s.code, form: 4, fid: g.fs.team });
  }
  return {
    staff,
    rounds: [{ id: 'R2026', name: 'ປີ 2026', status: 'setup', at: 0 }],
    kpi: [], peers, answers: [], sessions: [], results: [], config: null
  };
}
if (typeof module !== 'undefined') module.exports = { seedDb };
