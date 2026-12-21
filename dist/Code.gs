/* ===== scoring.js ===== */
// ສູດຄິດໄລ່ KPI ຕາມຄູ່ມື ຂໍ້ 13–14 ແລະ ຟອມ KPI 2026. ໃຊ້ຮ່ວມກັນ: Apps Script, browser, node tests.
// ທຸກຟອມ = ລາຍການ {t: ຫົວຂໍ້, u: ຫົວໜ່ວຍ, tg: ເປົ້າໝາຍ, w: ນ້ຳໜັກ}. ຜູ້ປະເມີນໃສ່ "% ທີ່ໄດ້" (0–100) ແຕ່ລະຂໍ້; ຄະແນນ = Σ(% × ນ້ຳໜັກ) / Σ ນ້ຳໜັກ.
const LEAD = 'ພາວະຄວາມເປັນຜູ້ນຳ';
const SPLIT_HEAD = { sup: 50, sub: 30, peer: 10, sac: 10 };
const SPLIT_STD = { sup: 80, sub: 0, peer: 10, sac: 10 };

// ຄັງຟອມ: ໂຫຼດຈາກໄຟລ໌ KPI_TO_Audit (HR ເພີ່ມ/ລຶບ/ແກ້ໄດ້ໃນ ໜ້າ HR › ຟອມ). kind: sup = ຫົວໜ້າສາຍງານປະເມີນ, peer = ເພື່ອນ, team = ລູກນ້ອງປະເມີນຫົວໜ້າ
const DEFAULT_FORMS = [
  { id: "team-head_dept", name: "ຟອມທີມປະເມີນ ພາວະຄວາມເປັນຜູ້ນຳ ຫົວໜ້າ-ຮອງພະແນກກ", folder: "KPI_ຫົວໜ້າ-ຮອງພະແນກ", kind: "team", items: [
    { t: "ວິໄສທັດ ແລະ ການວາງທິດທາງ: ກຳນົດເປົ້າໝາຍທີ່ຊັດເຈນ, ສື່ສານທິດທາງໃຫ້ທີມເຂົ້າໃຈ, ຄິດລ່ວງໜ້າ ບໍ່ພຽງແກ້ບັນຫາສະເພາະໜ້າ", u: "%", tg: "≥ 80%", w: 15 },
    { t: "ການຕັດສິນໃຈ: ຕັດສິນໃຈຢູ່ບົນຂໍ້ມູນ, ກ້າຕັດສິນໃຈໃນເວລາຈຳກັດ, ຮັບຜິດຊອບຜົນ", u: "%", tg: "≥ 80%", w: 15 },
    { t: "ການພັດທະນາ ແລະ ໃຫ້ອຳນາດລູກນ້ອງ: ໂຄ້ຊ/ສອນວຽກ, ມອບໝາຍວຽກເປັນ, ສ້າງຄົນຮຸ່ນຕໍ່ໄປ", u: "%", tg: "≥ 80%", w: 15 },
    { t: "ການສື່ສານ ແລະ ໂນ້ມນ້າວ: ຟັງເປັນ, ອະທິບາຍຊັດເຈນ, ໃຫ້ Feedback ຢ່າງສ້າງສັນ", u: "%", tg: "≥ 80%", w: 15 },
    { t: "ຈັນຍາບັນ & ຄວາມໂປ່ງໃສ: ໂປ່ງໃສ, ຮັກສາຄຳໝັ້ນສັນຍາ, ເປັນແບບຢ່າງ, ບໍ່ໃຊ້ອຳນາດເພື່ອຕົນ", u: "%", tg: "≥ 80%", w: 15 },
    { t: "ການບໍລິຫານທີມ ແລະ ຄວາມຂັດແຍ້ງ: ສ້າງທີມສາມັກຄີ, ຈັດການຄວາມຂັດແຍ້ງໄດ້", u: "%", tg: "≥ 80%", w: 15 },
    { t: "ການປັບຕົວ ແລະ ຮັບມືການປ່ຽນແປງ: ຢືດຢຸ່ນ, ນຳພາທີມຜ່ານການປ່ຽນແປງ, ຮຽນຮູ້ສິ່ງໃໝ່", u: "%", tg: "≥ 80%", w: 10 }
  ] },
  { id: "sup-head_dept", name: "ຟອມຫົວໜ້າສາຍງານປະເມີນ ພາວະຄວາມເປັນຜູ້ນຳ ຫົວໜ້າ-ຮອງພະແນກກ", folder: "KPI_ຫົວໜ້າ-ຮອງພະແນກ", kind: "sup", items: [
    { t: "ວິໄສທັດ & ຄິດຍຸດທະສາດ: ວາງທິດ, ຜັນຂະຫຍາຍແຜນຝ່າຍ ລົງສູ່ພະແນກ ເປັນຜົນທີ່ວັດໄດ້", u: "%", tg: "≥ 80%", w: 18 },
    { t: "ການຕັດສິນໃຈ: ຕັດສິນໃຈໃນສະພາບກົດດັນ/ຂໍ້ມູນບໍ່ຄົບ ແລະ ຮັບຜິດຊອບຜົນ", u: "%", tg: "≥ 80%", w: 14 },
    { t: "ນຳພາ & ພັດທະນາທີມ: ສ້າງທີມ, ແຜນການສ້າງຜູ້ສືບທອດ, ຮັກສາຄົນເກັ່ງ", u: "%", tg: "≥ 80%", w: 14 },
    { t: "ຄວາມຮັບຜິດຊອບ & ຜົນງານ: ຮັບຜິດຊອບເປົ້າໝາຍ ແລະ ຜົນງານ ຂອງພະແນກ", u: "%", tg: "≥ 80%", w: 14 },
    { t: "ຈັນຍາບັນ & ຄວາມໂປ່ງໃສ: ຊື່ສັດ, ກວດສອບໄດ້, ຫຼີກລ້ຽງພຶດຕິກຳສະແຫວງຫາຜົນປະໂຫຍດສ່ວນຕົວ ທີ່ກະທົບຕໍ່ບໍລິສັດ", u: "%", tg: "≥ 80%", w: 12 },
    { t: "ອິດທິພົນ & ການເຈລະຈາ: ປະສານ ແລະ ເຈລະຈາລະດັບປະຕິບັດ, ໂນ້ມນ້າວທີມ ແລະ ພະແນກກ່ຽວຂ້ອງ", u: "%", tg: "≥ 80%", w: 12 },
    { t: "ປັບຕົວ & ຂ້າມວັດທະນະທຳ: ເຮັດວຽກຫຼາຍສັນຊາດ, ຮັບມືການປ່ຽນແປງ", u: "%", tg: "≥ 80%", w: 10 },
    { t: "ບໍລິຫານຄວາມສ່ຽງ: ຄາດຄະເນ ແລະ ຮັບມືຄວາມສ່ຽງ ລະດັບໜ້າວຽກ/ພະແນກ ລ່ວງໜ້າ", u: "%", tg: "≥ 80%", w: 6 }
  ] },
  { id: "peer-head_dept", name: "ຟອມເພື່ອນຮ່ວມງານປະເມີນ ພາວະຄວາມເປັນຜູ້ນຳ ຫົວໜ້າ-ຮອງພະແນກກ", folder: "KPI_ຫົວໜ້າ-ຮອງພະແນກ", kind: "peer", items: [
    { t: "ການຮ່ວມມືຂ້າມຝ່າຍ (Collaboration): ຮ່ວມມື, ສະໜັບສະໜູນ ແລະ ປະສານງານກັບຝ່າຍອື່ນ ຢ່າງດີ", u: "%", tg: "≥ 80%", w: 20 },
    { t: "ການສື່ສານ ແລະ ແບ່ງປັນຂໍ້ມູນ: ສື່ສານຊັດເຈນ, ໃຫ້ຂໍ້ມູນທັນເວລາ, ບໍ່ປິດບັງ", u: "%", tg: "≥ 80%", w: 20 },
    { t: "ຄວາມເປັນມືອາຊີບ ແລະ ໜ້າເຊື່ອຖື: ຮັກສາຄຳໝັ້ນສັນຍາ, ໜ້າໄວ້ວາງໃຈ ໃນການເຮັດວຽກຮ່ວມ", u: "%", tg: "≥ 80%", w: 15 },
    { t: "ການແກ້ໄຂຄວາມຂັດແຍ້ງ ຢ່າງສ້າງສັນ: ຈັດການຄວາມເຫັນຕ່າງ ດ້ວຍເຫດຜົນ, ບໍ່ໃຊ້ອາລົມ", u: "%", tg: "≥ 80%", w: 15 },
    { t: "ການເຄົາລົບ ແລະ ມາລະຍາດ: ໃຫ້ກຽດເພື່ອນຮ່ວມງານ, ຮັບຟັງຄວາມເຫັນຜູ້ອື່ນ", u: "%", tg: "≥ 80%", w: 15 },
    { t: "ການເປັນແບບຢ່າງ ໃນອົງກອນ: ເປັນຕົວຢ່າງດ້ານຈັນຍາບັນ ແລະ ວັດທະນະທຳອົງກອນ", u: "%", tg: "≥ 80%", w: 15 }
  ] },
  { id: "team-head_sec", name: "ຟອມທີມປະເມີນ ພາວະຄວາມເປັນຜູ້ນຳ ຫົວໜ້າ-ຮອງພະແນກກ", folder: "KPI_ຫົວໜ້າຂະແໜງ", kind: "team", items: [
    { t: "ວິໄສທັດ ແລະ ການວາງທິດທາງ: ກຳນົດເປົ້າໝາຍທີ່ຊັດເຈນ, ສື່ສານທິດທາງໃຫ້ທີມເຂົ້າໃຈ, ຄິດລ່ວງໜ້າ ບໍ່ພຽງແກ້ບັນຫາສະເພາະໜ້າ", u: "%", tg: "≥ 80%", w: 15 },
    { t: "ການຕັດສິນໃຈ: ຕັດສິນໃຈຢູ່ບົນຂໍ້ມູນ, ກ້າຕັດສິນໃຈໃນເວລາຈຳກັດ, ຮັບຜິດຊອບຜົນ", u: "%", tg: "≥ 80%", w: 15 },
    { t: "ການພັດທະນາ ແລະ ໃຫ້ອຳນາດລູກນ້ອງ: ໂຄ້ຊ/ສອນວຽກ, ມອບໝາຍວຽກເປັນ, ສ້າງຄົນຮຸ່ນຕໍ່ໄປ", u: "%", tg: "≥ 80%", w: 15 },
    { t: "ການສື່ສານ ແລະ ໂນ້ມນ້າວ: ຟັງເປັນ, ອະທິບາຍຊັດເຈນ, ໃຫ້ Feedback ຢ່າງສ້າງສັນ", u: "%", tg: "≥ 80%", w: 15 },
    { t: "ຈັນຍາບັນ & ຄວາມໂປ່ງໃສ: ໂປ່ງໃສ, ຮັກສາຄຳໝັ້ນສັນຍາ, ເປັນແບບຢ່າງ, ບໍ່ໃຊ້ອຳນາດເພື່ອຕົນ", u: "%", tg: "≥ 80%", w: 15 },
    { t: "ການບໍລິຫານທີມ ແລະ ຄວາມຂັດແຍ້ງ: ສ້າງທີມສາມັກຄີ, ຈັດການຄວາມຂັດແຍ້ງໄດ້", u: "%", tg: "≥ 80%", w: 15 },
    { t: "ການປັບຕົວ ແລະ ຮັບມືການປ່ຽນແປງ: ຢືດຢຸ່ນ, ນຳພາທີມຜ່ານການປ່ຽນແປງ, ຮຽນຮູ້ສິ່ງໃໝ່", u: "%", tg: "≥ 80%", w: 10 }
  ] },
  { id: "sup-head_sec", name: "ຟອມຫົວໜ້າສາຍງານປະເມີນ ພາວະຄວາມເປັນຜູ້ນຳ ຫົວໜ້າຂະແໜງ", folder: "KPI_ຫົວໜ້າຂະແໜງ", kind: "sup", items: [
    { t: "ວິໄສທັດ & ວາງແຜນໜ້າວຽກ: ຜັນຂະຫຍາຍແຜນພະແນກ ເປັນແຜນປະຕິບັດຂອງຂະແໜງ ທີ່ວັດໄດ້", u: "%", tg: "≥ 80%", w: 18 },
    { t: "ການຕັດສິນໃຈ: ຕັດສິນໃຈໃນສະພາບກົດດັນ/ຂໍ້ມູນບໍ່ຄົບ ແລະ ຮັບຜິດຊອບຜົນ", u: "%", tg: "≥ 80%", w: 14 },
    { t: "ນຳພາ & ພັດທະນາທີມ: ຊີ້ນຳ, ສອນງານ ແລະ ພັດທະນາພະນັກງານໃນຂະແໜງ", u: "%", tg: "≥ 80%", w: 14 },
    { t: "ຄວາມຮັບຜິດຊອບ & ຜົນງານ: ຮັບຜິດຊອບເປົ້າໝາຍ ແລະ ຜົນງານ ຂອງຂະແໜງ", u: "%", tg: "≥ 80%", w: 14 },
    { t: "ຈັນຍາບັນ & ຄວາມໂປ່ງໃສ: ຊື່ສັດ, ກວດສອບໄດ້, ຫຼີກລ້ຽງພຶດຕິກຳສະແຫວງຫາຜົນປະໂຫຍດສ່ວນຕົວ ທີ່ກະທົບຕໍ່ບໍລິສັດ", u: "%", tg: "≥ 80%", w: 12 },
    { t: "ການສື່ສານ & ປະສານງານ: ສື່ສານຊັດເຈນ, ປະສານທີມ ແລະ ຂະແໜງກ່ຽວຂ້ອງ", u: "%", tg: "≥ 80%", w: 12 },
    { t: "ປັບຕົວ & ຮັບມືການປ່ຽນແປງ: ຢືດຢຸ່ນ, ຮັບມືວຽກຮີບດ່ວນ ແລະ ການປ່ຽນແປງ", u: "%", tg: "≥ 80%", w: 10 },
    { t: "ຄວບຄຸມຄຸນນະພາບ & ຄວາມສ່ຽງ: ຄວບຄຸມຄຸນນະພາບໜ້າວຽກ ແລະ ເຝົ້າລະວັງຄວາມສ່ຽງໃນຂະແໜງ", u: "%", tg: "≥ 80%", w: 6 }
  ] },
  { id: "peer-head_sec", name: "ຟອມເພື່ອນຮ່ວມງານປະເມີນ ພາວະຄວາມເປັນຜູ້ນຳ ຂອງ ເພື່ອນຮ່ວມງານຫົວໜ້າຂະແໜງ", folder: "KPI_ຫົວໜ້າຂະແໜງ", kind: "peer", items: [
    { t: "ການຮ່ວມມືຂ້າມຝ່າຍ: ຮ່ວມມື, ສະໜັບສະໜູນ ແລະ ປະສານງານກັບຝ່າຍອື່ນ ຢ່າງດີ", u: "%", tg: "≥ 80%", w: 20 },
    { t: "ການສື່ສານ ແລະ ແບ່ງປັນຂໍ້ມູນ: ສື່ສານຊັດເຈນ, ໃຫ້ຂໍ້ມູນທັນເວລາ, ບໍ່ປິດບັງ", u: "%", tg: "≥ 80%", w: 20 },
    { t: "ຄວາມເປັນມືອາຊີບ ແລະ ໜ້າເຊື່ອຖື: ຮັກສາຄຳໝັ້ນສັນຍາ, ໜ້າໄວ້ວາງໃຈ ໃນການເຮັດວຽກຮ່ວມ", u: "%", tg: "≥ 80%", w: 15 },
    { t: "ການແກ້ໄຂຄວາມຂັດແຍ້ງ ຢ່າງສ້າງສັນ: ຈັດການຄວາມເຫັນຕ່າງ ດ້ວຍເຫດຜົນ, ບໍ່ໃຊ້ອາລົມ", u: "%", tg: "≥ 80%", w: 15 },
    { t: "ການເຄົາລົບ ແລະ ມາລະຍາດ: ໃຫ້ກຽດເພື່ອນຮ່ວມງານ, ຮັບຟັງຄວາມເຫັນຜູ້ອື່ນ", u: "%", tg: "≥ 80%", w: 15 },
    { t: "ການເປັນແບບຢ່າງ ໃນອົງກອນ: ເປັນຕົວຢ່າງດ້ານຈັນຍາບັນ ແລະ ວັດທະນະທຳອົງກອນ", u: "%", tg: "≥ 80%", w: 15 }
  ] },
  { id: "sup-senior", name: "ຟອມຫົວໜ້າສາຍງານປະເມີນ ພາວະຄວາມເປັນຜູ້ນຳວິຊາການຂັ້ນສູງ", folder: "KPI_ວິຊາການຂັ້ນສູງ", kind: "sup", items: [
    { t: "ຄວາມຄິດລິເລີ່ມ & ອາສາ: ອາສາຮັບວຽກ, ສະເໜີໄອເດຍ ແລະ ລົງມືກ່ອນຖືກສັ່ງ", u: "%", tg: "≥ 80%", w: 18 },
    { t: "ການແກ້ບັນຫາ & ຄິດເປັນລະບົບ: ວິເຄາະ ແລະ ແກ້ບັນຫາ ດ້ວຍເຫດຜົນ", u: "%", tg: "≥ 80%", w: 14 },
    { t: "ຄວາມໜ້າເຊື່ອຖື & ຮັບຜິດຊອບ: ຮັບຜິດຊອບໜ້າວຽກ ໃຫ້ສຳເລັດ ໂດຍບໍ່ຕ້ອງຄວບຄຸມໃກ້ຊິດ", u: "%", tg: "≥ 80%", w: 14 },
    { t: "ການຮ່ວມມື & ຊ່ວຍເຫຼືອທີມ: ຊ່ວຍ, ສອນ ແລະ ເປັນທີ່ເພິ່ງພາ ຂອງເພື່ອນຮ່ວມງານ", u: "%", tg: "≥ 80%", w: 14 },
    { t: "ຈັນຍາບັນ & ເປັນແບບຢ່າງ: ຊື່ສັດ, ໂປ່ງໃສ ແລະ ວາງຕົວເປັນຕົວຢ່າງ", u: "%", tg: "≥ 80%", w: 12 },
    { t: "ການສື່ສານ & ໂນ້ມນ້າວ: ນຳສະເໜີ, ອະທິບາຍ ແລະ ໂນ້ມນ້າວ ໄດ້ຊັດເຈນ", u: "%", tg: "≥ 80%", w: 12 },
    { t: "ຄວາມກະຕືລືລົ້ນຮຽນຮູ້ & ພັດທະນາຕົນ: ຮຽນຮູ້ໄວ, ຮັບ Feedback ແລະ ພັດທະນາຕົນ (ລວມ AI)", u: "%", tg: "≥ 80%", w: 10 },
    { t: "ການປັບຕົວ & ຮັບມືການປ່ຽນແປງ: ຢືດຢຸ່ນ, ບໍ່ຫຍໍ້ທໍ້ ຕໍ່ວຽກຍາກ ຫຼື ການປ່ຽນແປງ", u: "%", tg: "≥ 80%", w: 6 }
  ] },
  { id: "peer-senior", name: "ຟອມເພື່ອນຮ່ວມງານປະເມີນ ພາວະຄວາມເປັນຜູ້ນຳວິຊາການຂັ້ນສູງ", folder: "KPI_ວິຊາການຂັ້ນສູງ", kind: "peer", items: [
    { t: "ການຮ່ວມມືຂ້າມຝ່າຍ: ຮ່ວມມື, ສະໜັບສະໜູນ ແລະ ປະສານງານກັບຝ່າຍອື່ນ ຢ່າງດີ", u: "%", tg: "≥ 80%", w: 20 },
    { t: "ການສື່ສານ ແລະ ແບ່ງປັນຂໍ້ມູນ: ສື່ສານຊັດເຈນ, ໃຫ້ຂໍ້ມູນທັນເວລາ, ບໍ່ປິດບັງ", u: "%", tg: "≥ 80%", w: 20 },
    { t: "ຄວາມເປັນມືອາຊີບ ແລະ ໜ້າເຊື່ອຖື: ຮັກສາຄຳໝັ້ນສັນຍາ, ໜ້າໄວ້ວາງໃຈ ໃນການເຮັດວຽກຮ່ວມ", u: "%", tg: "≥ 80%", w: 15 },
    { t: "ການແກ້ໄຂຄວາມຂັດແຍ້ງ ຢ່າງສ້າງສັນ: ຈັດການຄວາມເຫັນຕ່າງ ດ້ວຍເຫດຜົນ, ບໍ່ໃຊ້ອາລົມ", u: "%", tg: "≥ 80%", w: 15 },
    { t: "ການເຄົາລົບ ແລະ ມາລະຍາດ: ໃຫ້ກຽດເພື່ອນຮ່ວມງານ, ຮັບຟັງຄວາມເຫັນຜູ້ອື່ນ", u: "%", tg: "≥ 80%", w: 15 },
    { t: "ການເປັນແບບຢ່າງ ໃນອົງກອນ: ເປັນຕົວຢ່າງດ້ານຈັນຍາບັນ ແລະ ວັດທະນະທຳອົງກອນ", u: "%", tg: "≥ 80%", w: 15 }
  ] },
  { id: "sup-spec", name: "ຟອມຫົວໜ້າສາຍງານປະເມີນ ພາວະຄວາມເປັນຜູ້ນຳວິຊາການ", folder: "KPI_ວິຊາການ", kind: "sup", items: [
    { t: "ຄວາມຄິດລິເລີ່ມ & ອາສາ: ອາສາຮັບວຽກ, ສະເໜີໄອເດຍ ແລະ ລົງມືກ່ອນຖືກສັ່ງ", u: "%", tg: "≥ 80%", w: 18 },
    { t: "ການວາງແຜນ & ຈັດລຳດັບຄວາມສຳຄັນ: ວາງແຜນວຽກ, ຈັດລຳດັບກ່ອນ-ຫຼັງ ແລະ ບໍລິຫານເວລາໄດ້ດີ", u: "%", tg: "≥ 80%", w: 14 },
    { t: "ຄວາມໜ້າເຊື່ອຖື & ຮັບຜິດຊອບ: ຮັບຜິດຊອບໜ້າວຽກ ໃຫ້ສຳເລັດ ໂດຍບໍ່ຕ້ອງຄວບຄຸມໃກ້ຊິດ", u: "%", tg: "≥ 80%", w: 14 },
    { t: "ການຮ່ວມມື & ຊ່ວຍເຫຼືອທີມ: ຊ່ວຍ, ສອນ ແລະ ເປັນທີ່ເພິ່ງພາ ຂອງເພື່ອນຮ່ວມງານ", u: "%", tg: "≥ 80%", w: 14 },
    { t: "ຈັນຍາບັນ & ເປັນແບບຢ່າງ: ຊື່ສັດ, ໂປ່ງໃສ ແລະ ວາງຕົວເປັນຕົວຢ່າງ", u: "%", tg: "≥ 80%", w: 12 },
    { t: "ການແກ້ບັນຫາ & ຄິດເປັນລະບົບ: ວິເຄາະ ແລະ ແກ້ບັນຫາ ດ້ວຍເຫດຜົນ", u: "%", tg: "≥ 80%", w: 12 },
    { t: "ຄວາມກະຕືລືລົ້ນຮຽນຮູ້ & ພັດທະນາຕົນ: ຮຽນຮູ້ໄວ, ຮັບ Feedback ແລະ ພັດທະນາຕົນ (ລວມ AI)", u: "%", tg: "≥ 80%", w: 10 },
    { t: "ການປັບຕົວ & ຮັບມືການປ່ຽນແປງ: ຢືດຢຸ່ນ, ບໍ່ຍ່ອທໍ້ ຕໍ່ວຽກຍາກ ຫຼື ການປ່ຽນແປງ", u: "%", tg: "≥ 80%", w: 6 }
  ] },
  { id: "peer-spec", name: "ຟອມເພື່ອນຮ່ວມງານປະເມີນ ພາວະຄວາມເປັນຜູ້ນຳວິຊາການ", folder: "KPI_ວິຊາການ", kind: "peer", items: [
    { t: "ການຮ່ວມມືຂ້າມຝ່າຍ: ຮ່ວມມື, ສະໜັບສະໜູນ ແລະ ປະສານງານກັບຝ່າຍອື່ນ ຢ່າງດີ", u: "%", tg: "≥ 80%", w: 20 },
    { t: "ການສື່ສານ ແລະ ແບ່ງປັນຂໍ້ມູນ: ສື່ສານຊັດເຈນ, ໃຫ້ຂໍ້ມູນທັນເວລາ, ບໍ່ປິດບັງ", u: "%", tg: "≥ 80%", w: 20 },
    { t: "ຄວາມເປັນມືອາຊີບ ແລະ ໜ້າເຊື່ອຖື: ຮັກສາຄຳໝັ້ນສັນຍາ, ໜ້າໄວ້ວາງໃຈ ໃນການເຮັດວຽກຮ່ວມ", u: "%", tg: "≥ 80%", w: 15 },
    { t: "ການແກ້ໄຂຄວາມຂັດແຍ້ງ ຢ່າງສ້າງສັນ: ຈັດການຄວາມເຫັນຕ່າງ ດ້ວຍເຫດຜົນ, ບໍ່ໃຊ້ອາລົມ", u: "%", tg: "≥ 80%", w: 15 },
    { t: "ການເຄົາລົບ ແລະ ມາລະຍາດ: ໃຫ້ກຽດເພື່ອນຮ່ວມງານ, ຮັບຟັງຄວາມເຫັນຜູ້ອື່ນ", u: "%", tg: "≥ 80%", w: 15 },
    { t: "ການເປັນແບບຢ່າງ ໃນອົງກອນ: ເປັນຕົວຢ່າງດ້ານຈັນຍາບັນ ແລະ ວັດທະນະທຳອົງກອນ", u: "%", tg: "≥ 80%", w: 15 }
  ] },
  { id: "sup-service", name: "ຟອມຫົວໜ້າສາຍງານປະເມີນ ພາວະຄວາມເປັນຜູ້ນຳວິຊາການສະໜັບສະໜູນ", folder: "KPI_ວິຊາການສະໜັບສະໜູນ", kind: "sup", items: [
    { t: "ຄວາມຮັບຜິດຊອບຕໍ່ໜ້າວຽກ: ຮັບຜິດຊອບໜ້າວຽກຂອງຕົນ ໃຫ້ສຳເລັດຄົບຖ້ວນ ແລະ ທັນເວລາ", u: "%", tg: "≥ 80%", w: 18 },
    { t: "ຄຸນນະພາບ & ຄວາມຖືກຕ້ອງ: ເຮັດວຽກ ຖືກຕ້ອງ, ຄົບຖ້ວນ, ຂໍ້ຜິດພາດໜ້ອຍ", u: "%", tg: "≥ 80%", w: 14 },
    { t: "ການເຮັດວຽກເປັນທີມ: ຮ່ວມມື, ຊ່ວຍເຫຼືອ ແລະ ແບ່ງປັນກັບເພື່ອນຮ່ວມງານ", u: "%", tg: "≥ 80%", w: 14 },
    { t: "ຄວາມຕັ້ງໃຈ & ຄວາມກະຕືລືລົ້ນ: ຕັ້ງໃຈ, ອາສາຮັບວຽກ ແລະ ແກ້ບັນຫາດ້ວຍຕົນເອງ", u: "%", tg: "≥ 80%", w: 14 },
    { t: "ຈັນຍາບັນ & ຄວາມຊື່ສັດ: ຊື່ສັດ, ໂປ່ງໃສ ແລະ ຮັກສາຄວາມລັບ", u: "%", tg: "≥ 80%", w: 12 },
    { t: "ການຮຽນຮູ້ & ພັດທະນາຕົນເອງ: ຮຽນຮູ້ສິ່ງໃໝ່ ແລະ ພັດທະນາທັກສະ (ລວມທັງ AI)", u: "%", tg: "≥ 80%", w: 12 },
    { t: "ຄວາມກະຕືລືລົ້ນຮຽນຮູ້ & ພັດທະນາຕົນ: ຮຽນຮູ້ໄວ, ຮັບ Feedback ແລະ ພັດທະນາຕົນ (ລວມ AI)", u: "%", tg: "≥ 80%", w: 10 },
    { t: "ການປັບຕົວ: ຢືດຢຸ່ນ, ຮັບມືວຽກຮີບດ່ວນ ແລະ ການປ່ຽນແປງ", u: "%", tg: "≥ 80%", w: 6 }
  ] },
  { id: "peer-service", name: "ຟອມເພື່ອນຮ່ວມງານປະເມີນ ພາວະຄວາມເປັນຜູ້ນຳວິຊາການສະໜັບສະໜູນ", folder: "KPI_ວິຊາການສະໜັບສະໜູນ", kind: "peer", items: [
    { t: "ການຮ່ວມມືຂ້າມຝ່າຍ: ຮ່ວມມື, ສະໜັບສະໜູນ ແລະ ປະສານງານກັບຝ່າຍອື່ນ ຢ່າງດີ", u: "%", tg: "≥ 80%", w: 20 },
    { t: "ການສື່ສານ ແລະ ແບ່ງປັນຂໍ້ມູນ: ສື່ສານຊັດເຈນ, ໃຫ້ຂໍ້ມູນທັນເວລາ, ບໍ່ປິດບັງ", u: "%", tg: "≥ 80%", w: 20 },
    { t: "ຄວາມເປັນມືອາຊີບ ແລະ ໜ້າເຊື່ອຖື: ຮັກສາຄຳໝັ້ນສັນຍາ, ໜ້າໄວ້ວາງໃຈ ໃນການເຮັດວຽກຮ່ວມ", u: "%", tg: "≥ 80%", w: 15 },
    { t: "ການແກ້ໄຂຄວາມຂັດແຍ້ງ ຢ່າງສ້າງສັນ: ຈັດການຄວາມເຫັນຕ່າງ ດ້ວຍເຫດຜົນ, ບໍ່ໃຊ້ອາລົມ", u: "%", tg: "≥ 80%", w: 15 },
    { t: "ການເຄົາລົບ ແລະ ມາລະຍາດ: ໃຫ້ກຽດເພື່ອນຮ່ວມງານ, ຮັບຟັງຄວາມເຫັນຜູ້ອື່ນ", u: "%", tg: "≥ 80%", w: 15 },
    { t: "ການເປັນແບບຢ່າງ ໃນອົງກອນ: ເປັນຕົວຢ່າງດ້ານຈັນຍາບັນ ແລະ ວັດທະນະທຳອົງກອນ", u: "%", tg: "≥ 80%", w: 15 }
  ] },
  { id: "sup-secret", name: "ຟອມຫົວໜ້າ ປະເມີນພາວະຄວາມເປັນຜູ້ນຳ ກອງເລຂາ", folder: "KPI_ກອເລຂາ", kind: "sup", items: [
    { t: "ວິໄສທັດ & ຄິດເປັນລະບົບ: ກັ່ນຕອງ-ສັງລວມ ຂໍ້ມູນຊັບຊ້ອນ ເປັນ ຂໍ້ສະເໜີແນະ ໃຫ້ຄະນະບໍລິຫານ", u: "%", tg: "≥ 85%", w: 16 },
    { t: "ການເປັນຕົວແທນ ຄະນະບໍລິຫານ: ສື່ສານ/ຖ່າຍທອດນະໂຍບາຍ ຢ່າງເໝາະສົມ ແລະ ໜ້າເຊື່ອຖື", u: "%", tg: "≥ 85%", w: 14 },
    { t: "ການສະໜັບສະໜູນການຕັດສິນໃຈ: ກ້າຄິດ, ກ້າສະເໜີ ທາງເລືອກ ໃນຂອບເຂດອໍານາດ", u: "%", tg: "≥ 85%", w: 14 },
    { t: "ການເປັນເຈົ້າການ & ຄາດການລ່ວງໜ້າ: ຫ້າວຫັນ, ຄາດຄວາມສ່ຽງ, ບໍລິຫານເວລາ ໂດຍບໍ່ຕ້ອງລໍຖ້າ", u: "%", tg: "≥ 85%", w: 12 },
    { t: "ຈັນຍາບັນ & ຄວາມໂປ່ງໃສຂັ້ນສູງ: ຊື່ສັດ, ຮັກສາຄວາມລັບ, ປົກປ້ອງຜົນປະໂຫຍດອົງກອນ", u: "%", tg: "≥ 90%", w: 14 },
    { t: "ວາທະສິນ & ການສື່ສານ: ຕິດຕາມ-ປະສານ ໜັກແໜ້ນ ແຕ່ຮັກສາສາຍພົວພັນອັນດີ, ໂນ້ມນ້າວ ໄດ້ຊັດເຈນ", u: "%", tg: "≥ 85%", w: 12 },
    { t: "ຄວາມກະຕືລືລົ້ນຮຽນຮູ້ & ພັດທະນາຕົນ: ຮຽນຮູ້ໄວ, ຮັບ Feedback (ລວມ AI)", u: "%", tg: "≥ 85%", w: 10 },
    { t: "ການປັບຕົວ & ຄວບຄຸມສະຕິ ພາຍໃຕ້ຄວາມກົດດັນ: ຮັກສາຄວາມເປັນມືອາຊີບ", u: "%", tg: "≥ 85%", w: 8 }
  ] },
  { id: "peer-secret", name: "ຟອມເພື່ອຮ່ວມງານປະເມີນພາວະຄວາມເປັນຜູ້ນຳ", folder: "KPI_ກອເລຂາ", kind: "peer", items: [
    { t: "ການປະສານງານ & ຮ່ວມມື: ເປັນຂົວຕໍ່ ຄະນະບໍລິຫານ ແລະ ຝ່າຍ ໃຫ້ຄ່ອງຕົວ ແລະ ໄຫຼລື່ນ", u: "%", tg: "≥ 80%", w: 20 },
    { t: "ການສື່ສານ & ແບ່ງປັນຂໍ້ມູນ: ສື່ສານຊັດເຈນ, ໃຫ້ຂໍ້ມູນທັນເວລາ, ບໍ່ປິດບັງ", u: "%", tg: "≥ 80%", w: 20 },
    { t: "ຄວາມເປັນມືອາຊີບ & ໜ້າເຊື່ອຖື: ຮັກສາຄຳໝັ້ນສັນຍາ, ໜ້າໄວ້ວາງໃຈ", u: "%", tg: "≥ 80%", w: 18 },
    { t: "ຄວາມເປັນກາງ & ຍຸຕິທຳ: ວາງຕົວເປັນກາງ ໃນຖານະຕົວແທນຄະນະ, ບໍ່ລຳອຽງ", u: "%", tg: "≥ 80%", w: 17 },
    { t: "ການເຄົາລົບ & ມາລະຍາດ: ໃຫ້ກຽດ ແລະ ຮັບຟັງເພື່ອນຮ່ວມງານ", u: "%", tg: "≥ 80%", w: 13 },
    { t: "ຈິດໃຈບໍລິການ & ເປັນແບບຢ່າງ: ຊ່ວຍເຫຼືອ, ອຳນວຍຄວາມສະດວກ, ເປັນຕົວຢ່າງ", u: "%", tg: "≥ 80%", w: 12 }
  ] }
];

const DEFAULT_CONFIG = {
  lib: 4,   // ເວີຊັນຄັງຟອມ (ຊື່ຕາມໄຟລ໌ KPI_TO_Audit). ປ່ຽນເລກນີ້ = ການຕັ້ງຄ່າເກົ່າທີ່ບັນທຶກໄວ້ ຖືກປ່ຽນເປັນຄັງໃໝ່
  orgName: 'ກຸ່ມບໍລິສັດ ລາວໃຕ້ ການຄ້າ ແລະ ການລົງທຶນ ຈຳກັດ',
  forms: DEFAULT_FORMS,
  groups: {
    HEAD_DEPT: {
      name: "ຫົວໜ້າ/ຮອງພະແນກ", folder: "KPI_ຫົວໜ້າ-ຮອງພະແນກ", file: "KPI_ຫົວໜ້າ-ຮອງພະແນກ_2026", w: [60, 20, 15, 5], split: SPLIT_HEAD, iiName: LEAD,
      fs: {"sup": "sup-head_dept", "peer": "peer-head_dept", "team": "team-head_dept"},
      iii: [
        { t: "ການປະຕິບັດ ລະບຽບ ໂມງເວລາ ໂມງເຂົ້າການ ອີງຕາມ ບົດລາຍງານຂອງຝ່າຍ HR", u: "%", tg: "≥ 90%", w: 4 },
        { t: "ຄວາມທັນເວລາ ແລະ ຄົບຖ້ວນ ຂອງລາຍງານ (ເດືອນ/ໄຕມາດ/ປີ)", u: "%", tg: "≥ 95%", w: 3 },
        { t: "ການປະຕິບັດຕາມລະບຽບ ແລະ ຄຳສັ່ງພາຍໃນ", u: "%", tg: "≥ 95%", w: 2 },
        { t: "ການປະຕິບັດຕາມຂັ້ນຕອນ ແລະ ມາດຕະຖານວຽກ", u: "%", tg: "≥ 95%", w: 2 },
        { t: "ຄວາມຊື່ສັດ ແລະ ຈັນຍາບັນ ແລະ ຮັກສາຄວາມລັບທຸລະກິດ-ຄູ່ຮ່ວມມື", u: "ກໍລະນີ", tg: "0 ກໍລະນີ", w: 2 },
        { t: "ການເປັນແບບຢ່າງ, ການເຂົ້າຮ່ວມກິດຈະກຳ ແລະ ສົ່ງເສີມວັດທະນະທຳອົງກອນ", u: "%", tg: "≥ 70%", w: 2 }
      ],
      iv: [
        { t: "ຕິດຕາມ ແລະ ວິເຄາະສະພາບການເຄື່ອນໄຫວດ້ານເສດຖະກິດ-ການເມືອງ ພາຍໃນປະເທດຂອງຕົນ - ອາຊຽນ ແລະ ລະດັບສາກົນ.", u: "%", tg: "≥ 80%", w: 3 },
        { t: "ການສ້າງ & ຮັກສາສາຍພົວພັນກັບພາກລັດ ແລະ ຄູ່ຮ່ວມທຸລະກິດ ຢ່າງຕໍ່ເນື່ອງ", u: "%", tg: "≥ 80%", w: 1 },
        { t: "ຄວາມຮັບຜິດຊອບຕໍ່ສັງຄົມ", u: "%", tg: "≥ 80%", w: 1 }
      ]
    },
    HEAD_SEC: {
      name: "ຫົວໜ້າຂະແໜງ", folder: "KPI_ຫົວໜ້າຂະແໜງ", file: "KPI_ຫົວໜ້າຂະແໜງ_2026", w: [65, 15, 15, 5], split: SPLIT_HEAD, iiName: LEAD,
      fs: {"sup": "sup-head_sec", "peer": "peer-head_sec", "team": "team-head_sec"},
      iii: [
        { t: "ການປະຕິບັດ ລະບຽບ ໂມງເວລາ ໂມງເຂົ້າການ ອີງຕາມ ບົດລາຍງານຂອງຝ່າຍ HR", u: "%", tg: "≥ 90%", w: 4 },
        { t: "ຄວາມທັນເວລາ ແລະ ຄົບຖ້ວນ ຂອງລາຍງານ (ເດືອນ/ໄຕມາດ/ປີ)", u: "%", tg: "≥ 95%", w: 3 },
        { t: "ການປະຕິບັດຕາມລະບຽບ ແລະ ຄຳສັ່ງພາຍໃນ", u: "%", tg: "≥ 95%", w: 2 },
        { t: "ການປະຕິບັດຕາມຂັ້ນຕອນ ແລະ ມາດຕະຖານວຽກ", u: "%", tg: "≥ 95%", w: 2 },
        { t: "ຄວາມຊື່ສັດ ແລະ ຈັນຍາບັນ ແລະ ຮັກສາຄວາມລັບທຸລະກິດ-ຄູ່ຮ່ວມມື", u: "ກໍລະນີ", tg: "0 ກໍລະນີ", w: 2 },
        { t: "ການເປັນແບບຢ່າງ, ການເຂົ້າຮ່ວມກິດຈະກຳ ແລະ ສົ່ງເສີມວັດທະນະທຳອົງກອນ", u: "%", tg: "≥ 70%", w: 2 }
      ],
      iv: [
        { t: "ຕິດຕາມ ແລະ ວິເຄາະສະພາບການເຄື່ອນໄຫວດ້ານເສດຖະກິດ-ການເມືອງ ພາຍໃນປະເທດຂອງຕົນ - ອາຊຽນ ແລະ ລະດັບສາກົນ.", u: "%", tg: "≥ 80%", w: 3 },
        { t: "ການສ້າງ & ຮັກສາສາຍພົວພັນກັບພາກລັດ ແລະ ຄູ່ຮ່ວມທຸລະກິດ ຢ່າງຕໍ່ເນື່ອງ", u: "%", tg: "≥ 80%", w: 1 },
        { t: "ຄວາມຮັບຜິດຊອບຕໍ່ສັງຄົມ", u: "%", tg: "≥ 80%", w: 1 }
      ]
    },
    SENIOR: {
      name: "ວິຊາການຂັ້ນສູງ", folder: "KPI_ວິຊາການຂັ້ນສູງ", file: "KPI_ວິຊາການຂັ້ນສູງ_2026", w: [70, 12, 15, 3], split: SPLIT_STD, iiName: LEAD,
      fs: {"sup": "sup-senior", "peer": "peer-senior"},
      iii: [
        { t: "ການປະຕິບັດ ລະບຽບ ໂມງເວລາ ໂມງເຂົ້າການ ອີງຕາມ ບົດລາຍງານຂອງຝ່າຍ HR", u: "%", tg: "≥ 90%", w: 4 },
        { t: "ຄວາມທັນເວລາ ແລະ ຄົບຖ້ວນ ຂອງລາຍງານ (ເດືອນ/ໄຕມາດ/ປີ)", u: "%", tg: "≥ 95%", w: 3 },
        { t: "ການປະຕິບັດຕາມລະບຽບ ແລະ ຄຳສັ່ງພາຍໃນ", u: "%", tg: "≥ 95%", w: 2 },
        { t: "ການປະຕິບັດຕາມຂັ້ນຕອນ ແລະ ມາດຕະຖານວຽກ", u: "%", tg: "≥ 95%", w: 2 },
        { t: "ຄວາມຊື່ສັດ ແລະ ຈັນຍາບັນ ແລະ ຮັກສາຄວາມລັບທຸລະກິດ-ຄູ່ຮ່ວມມື", u: "ກໍລະນີ", tg: "0 ກໍລະນີ", w: 2 },
        { t: "ການເປັນແບບຢ່າງ, ການເຂົ້າຮ່ວມກິດຈະກຳ ແລະ ສົ່ງເສີມວັດທະນະທຳອົງກອນ", u: "%", tg: "≥ 70%", w: 2 }
      ],
      iv: [
        { t: "ຕິດຕາມ ແລະ ວິເຄາະສະພາບການເຄື່ອນໄຫວດ້ານເສດຖະກິດ-ການເມືອງ ພາຍໃນປະເທດຂອງຕົນ - ອາຊຽນ ແລະ ລະດັບສາກົນ.", u: "%", tg: "≥ 80%", w: 1 },
        { t: "ການສ້າງ & ຮັກສາສາຍພົວພັນກັບພາກລັດ ແລະ ຄູ່ຮ່ວມທຸລະກິດ ຢ່າງຕໍ່ເນື່ອງ", u: "%", tg: "≥ 80%", w: 1 },
        { t: "ຄວາມຮັບຜິດຊອບຕໍ່ສັງຄົມ", u: "%", tg: "≥ 80%", w: 1 }
      ]
    },
    SPEC: {
      name: "ວິຊາການ", folder: "KPI_ວິຊາການ", file: "KPI_ວິຊາການ_2026", w: [75, 7, 15, 3], split: SPLIT_STD, iiName: LEAD,
      fs: {"sup": "sup-spec", "peer": "peer-spec"},
      iii: [
        { t: "ການປະຕິບັດ ລະບຽບ ໂມງເວລາ ໂມງເຂົ້າການ ອີງຕາມ ບົດລາຍງານຂອງຝ່າຍ HR", u: "%", tg: "≥ 90%", w: 5 },
        { t: "ການປະຕິບັດຕາມລະບຽບ ແລະ ຄຳສັ່ງພາຍໃນ", u: "%", tg: "≥ 95%", w: 3 },
        { t: "ການປະຕິບັດຕາມຂັ້ນຕອນ ແລະ ມາດຕະຖານວຽກ", u: "%", tg: "≥ 95%", w: 3 },
        { t: "ຄວາມຊື່ສັດ ແລະ ຈັນຍາບັນ", u: "ກໍລະນີ", tg: "0 ກໍລະນີ", w: 2 },
        { t: "ການເປັນແບບຢ່າງ, ການເຂົ້າຮ່ວມກິດຈະກຳ ແລະ ສົ່ງເສີມວັດທະນະທຳອົງກອນ", u: "%", tg: "≥ 70%", w: 2 }
      ],
      iv: [
        { t: "ຕິດຕາມ ແລະ ວິເຄາະສະພາບການເຄື່ອນໄຫວດ້ານເສດຖະກິດ-ການເມືອງ ພາຍໃນປະເທດຂອງຕົນ - ອາຊຽນ ແລະ ລະດັບສາກົນ.", u: "%", tg: "≥ 80%", w: 1 },
        { t: "ການສ້າງ & ຮັກສາສາຍພົວພັນກັບພາກລັດ ແລະ ຄູ່ຮ່ວມທຸລະກິດ ຢ່າງຕໍ່ເນື່ອງ", u: "%", tg: "≥ 80%", w: 1 },
        { t: "ຄວາມຮັບຜິດຊອບຕໍ່ສັງຄົມ", u: "%", tg: "≥ 80%", w: 1 }
      ]
    },
    SERVICE: {
      name: "ບໍລິການ ແລະ ສະໜັບສະໜູນ", folder: "KPI_ວິຊາການສະໜັບສະໜູນ", file: "KPI_ວິຊາການສະໜັບສະໜູນ_2026", w: [80, 5, 15, 0], split: SPLIT_STD, iiName: 'ດ້ານທັດສະນະຄະຕິ',
      fs: {"sup": "sup-service", "peer": "peer-service"},
      iii: [
        { t: "ການປະຕິບັດ ລະບຽບ ໂມງເວລາ ໂມງເຂົ້າການ ອີງຕາມ ບົດລາຍງານຂອງຝ່າຍ HR", u: "%", tg: "≥ 90%", w: 5 },
        { t: "ການປະຕິບັດຕາມລະບຽບ ແລະ ຄຳສັ່ງພາຍໃນ", u: "%", tg: "≥ 95%", w: 3 },
        { t: "ການປະຕິບັດຕາມຂັ້ນຕອນ ແລະ ມາດຕະຖານວຽກ", u: "%", tg: "≥ 95%", w: 3 },
        { t: "ຄວາມຊື່ສັດ ແລະ ຈັນຍາບັນ", u: "ກໍລະນີ", tg: "0 ກໍລະນີ", w: 2 },
        { t: "ການເປັນແບບຢ່າງ, ການເຂົ້າຮ່ວມກິດຈະກຳ ແລະ ສົ່ງເສີມວັດທະນະທຳອົງກອນ", u: "%", tg: "≥ 70%", w: 2 }
      ],
      iv: []
    },
    // AUDIT ຍັງບໍ່ມີໄຟລ໌: ໃຊ້ຟອມວິຊາການໄປກ່ອນ — HR ປ່ຽນໄດ້ໃນ ໜ້າ HR › ຟອມ
    AUDIT: {
      name: 'ຄະນະກວດສອບພາຍໃນ', folder: '', file: '', w: [60, 20, 15, 5], split: SPLIT_STD, iiName: 'ຄວາມເປັນອິດສະຫຼະ ແລະ ຈັນຍາບັນ',
      fs: {"sup": "sup-spec", "peer": "peer-spec"},
      iii: [
        { t: "ວິໄນ ເວລາເຮັດວຽກ", u: '%', tg: '', w: 1 },
        { t: "ການປະຕິບັດຕາມລະບຽບ ແລະ ຄຳສັ່ງພາຍໃນ", u: '%', tg: '', w: 1 },
        { t: "ການປະຕິບັດຕາມຂັ້ນຕອນ ແລະ ມາດຕະຖານການກວດສອບ", u: '%', tg: '', w: 1 },
        { t: "ການເປັນແບບຢ່າງ, ການເຂົ້າຮ່ວມກິດຈະກຳ ແລະ ສົ່ງເສີມວັດທະນະທຳອົງກອນ", u: '%', tg: '', w: 1 }
      ],
      iv: [
        { t: "ຕິດຕາມ ແລະ ວິເຄາະສະພາບການເຄື່ອນໄຫວດ້ານເສດຖະກິດ-ການເມືອງ ພາຍໃນປະເທດຂອງຕົນ - ອາຊຽນ ແລະ ລະດັບສາກົນ.", u: '%', tg: '', w: 1 },
        { t: "ການສ້າງ & ຮັກສາສາຍພົວພັນກັບພາກລັດ ແລະ ຄູ່ຮ່ວມທຸລະກິດ ຢ່າງຕໍ່ເນື່ອງ", u: '%', tg: '', w: 1 },
        { t: "ຄວາມຮັບຜິດຊອບຕໍ່ສັງຄົມ", u: '%', tg: '', w: 1 }
      ]
    },
    SECRET: {
      name: 'ຄະນະກອງເລຂາ', folder: 'KPI_ກອເລຂາ', file: 'KPI_ກອເລຂາ_2026', w: [50, 20, 25, 5], split: SPLIT_STD, iiName: LEAD,
      fs: {"sup": "sup-secret", "peer": "peer-secret"},
      iii: [
      { t: "ການປະຕິບັດ ລະບຽບ ໂມງເວລາ ໂມງເຂົ້າການ ອີງຕາມ ບົດລາຍງານຂອງຝ່າຍ HR", u: "%", tg: "≥ 90%", w: 8 },
      { t: "ຮັກສາຄວາມລັບ ຂອງເອກະສານ & ຂໍ້ມູນຄະນະບໍລິຫານ ຢ່າງເຄັ່ງຄັດ", u: "ກໍລະນີ", tg: "0 ກໍລະນີ", w: 6 },
      { t: "ຄວາມຊື່ສັດ, ໂປ່ງໃສ & ຫຼີກລ້ຽງ ການຫາຜົນປະໂຫຍດຈາກໜ້າທີ່ຕຳແໜ່ງ", u: "ກໍລະນີ", tg: "0 ກໍລະນີ", w: 5 },
      { t: "ການເປັນແບບຢ່າງ, ການເຂົ້າຮ່ວມກິດຈະກຳ ແລະ ສົ່ງເສີມວັດທະນະທຳອົງກອນ", u: "%", tg: "≥ 70%", w: 4 },
      { t: "ພ້ອມເຮັດວຽກນອກເວລາ ຫຼື ເດີນທາງຕ່າງແຂວງ/ຕ່າງປະເທດ ຕາມການມອບໝາຍ", u: "%", tg: "≥ 90%", w: 2 }
      ],
      iv: [
      { t: "ການສ້າງ ແລະ ຮັກສາສາຍພົວພັນກັບພາກລັດ", u: "%", tg: "≥ 80%", w: 1.5 },
      { t: "ການຕິດຕາມ ແລະ ວິເຄາະສະພາບເສດຖະກິດ-ການເມືອງ", u: "%", tg: "≥ 80%", w: 2 },
      { t: "ຄວາມຮັບຜິດຊອບຕໍ່ສັງຄົມ", u: "%", tg: "≥ 80%", w: 1.5 }
      ]
    }
  },
  iTemplate: ['ໜ້າທີ່ຮັບຜິດຊອບ', 'ໜ້າທີ່ຮັບຜິດຊອບເພີ່ມ (ຖ້າມີ)', 'ຄວາມຮູ້ດ້ານວິຊາສະເພາະ', 'ຄວາມຮູ້ນຳໃຊ້ເຄື່ອງມືດ້ານເທັກໂນໂລຊີທັນສະໄຫມເຂົ້າໃນການເຮັດວຽກ (AI)']
};

const GRADES = [[95, 'A', 'ຜົນງານເກີນເປົ້າໝາຍ'], [85, 'B', 'ບັນລຸເປົ້າໝາຍຄົບຖ້ວນ'], [75, 'C', 'ຢູ່ໃນເກນມາດຕະຖານ (ຕ້ອງພັດທະນາຕື່ມ)'],
  [65, 'D', 'ຫຼຸດມາດຕະຖານ'], [-1, 'E', 'ບໍ່ຜ່ານມາດຕະຖານ']];

// ຄະແນນສະເລ່ຍຖ່ວງນ້ຳໜັກ: v = [% 0–100], w = [ນ້ຳໜັກ]
function wavg(v, w) {
  if (!v || !v.length) return null;
  let s = 0, t = 0;
  v.forEach((x, i) => { const k = Number(w[i]) || 0; s += (Number(x) || 0) * k; t += k; });
  return t ? s / t : null;
}
const weights = items => items.map(i => i.w);
function round1(x) { return Math.round((x + 1e-9) * 10) / 10; }
function grade(total) { return total == null ? null : GRADES.find(g => total >= g[0])[1]; }
function gradeText(g) { const r = GRADES.find(x => x[1] === g); return r ? r[2] : ''; }
function hasSub(cfg, code) { const g = cfg.groups[code]; return !!g && g.split.sub > 0; }
function avg(list) { return list.length ? list.reduce((a, b) => a + b, 0) / list.length : null; }

// items: KPI ດ້ານ I [{w}], f1 = {i:[% ບັນລຸ], iii:[%], iv:[%], sac:%}, f2/f3list/f4list = [{v:[%], w:[ນ້ຳໜັກ]}]
// ກຸ່ມ + ຄ່າສະເພາະຄົນຈາກໄຟລ໌ KPI ຂອງຄົນນັ້ນ (kpi.ex = {w, split, iii, iv}): ທຸກຢ່າງຕົງຕາມໄຟລ໌ ຖ້າໄຟລ໌ມີ, ບໍ່ດັ່ງນັ້ນໃຊ້ຄ່າຂອງກຸ່ມ
function effG(cfg, code, kpi) {
  const g = cfg.groups[code], ex = kpi && kpi.ex;
  if (!g || !ex) return g;
  const o = Object.assign({}, g);
  if (ex.w) o.w = ex.w;
  if (ex.split) o.split = Object.assign({ sup: 0, sub: 0, peer: 0, sac: 0 }, ex.split);
  if (ex.iii) o.iii = ex.iii;
  if (ex.iv) o.iv = ex.iv;
  if (ex.iiRows) o.iiRows = ex.iiRows;
  if (ex.iv0) o.iv0 = ex.iv0;
  o.iiName = LEAD;   // ທຸກໄຟລ໌ KPI ຂຽນຫົວຂໍ້ດ້ານ II ວ່າ "ພາວະຄວາມເປັນຜູ້ນຳ"
  return o;
}
function score(cfg, code, items, f1, f2, f3list, f4list, kpi) {
  const g = effG(cfg, code, kpi), w = g.w, sp = g.split;
  const form = a => (a ? wavg(a.v, a.w) : null);
  const f2l = Array.isArray(f2) ? f2 : f2 ? [f2] : [];   // ຫຼາຍຟອມຫົວໜ້າ → ສະເລ່ຍ
  const parts = {
    sup: f1 && f1.sup != null ? f1.sup : avg(f2l.map(form).filter(x => x != null)),   // ໄຟລ໌ KPI ມີແຖວຫົວໜ້າ → ຜູ້ປະເມີນລວມກອກໃນຟອມ 1
    sac: f1 && sp.sac ? f1.sac : null,
    peer: kpi && kpi.ex && kpi.ex.peerHR != null ? kpi.ex.peerHR : avg((f3list || []).map(form).filter(x => x != null)),   // HR ກອກເອງ (ເອົາຈາກສະເລ່ຍເພື່ອນ) ມາກ່ອນ
    sub: sp.sub > 0 ? avg((f4list || []).map(form).filter(x => x != null)) : null
  };
  let num = 0, den = 0, redistributed = false;
  for (const k of ['sup', 'sub', 'peer', 'sac']) {
    if (!sp[k]) continue;
    if (parts[k] == null) { redistributed = true; continue; }
    num += parts[k] * sp[k]; den += sp[k];
  }
  const II = (den ? num / den : 0) * w[1] / 100;
  const n = { peer: (f3list || []).length, sub: (f4list || []).length };
  if (!f1) return { complete: false, I: null, II, III: null, IV: null, total: null, grade: null, parts, n, redistributed };
  const I = items.reduce((s, it, idx) => s + (Number(f1.i[idx]) || 0) * it.w / 100, 0);
  const III = (wavg(f1.iii, weights(g.iii)) || 0) * w[2] / 100;
  const IV = w[3] ? (wavg(f1.iv, weights(g.iv)) || 0) * w[3] / 100 : 0;
  const total = round1(I + II + III + IV);
  // ລະດັບຕັດຈາກຄະແນນບໍ່ປັດເສດ ຄືສູດ Excel (IF(H>=0.95…)); ຄະແນນທີ່ສະແດງປັດ 1 ຕຳແໜ່ງ
  return { complete: true, I, II, III, IV, total, grade: grade(I + II + III + IV), parts, n, redistributed };
}

const FORM_KINDS = { sup: 'ຫົວໜ້າສາຍງານປະເມີນ', peer: 'ເພື່ອນຮ່ວມງານປະເມີນ', team: 'ລູກນ້ອງປະເມີນຫົວໜ້າ' };
function checkItems(items, label, errs, min) {
  if (!Array.isArray(items) || items.length < (min || 0)) { errs.push(`${label}: ຕ້ອງມີຢ່າງໜ້ອຍ ${min} ຂໍ້`); return; }
  items.forEach((it, i) => {
    if (!String(it.t || '').trim()) errs.push(`${label} ຂໍ້ ${i + 1}: ບໍ່ມີຫົວຂໍ້`);
    if (!(Number(it.w) > 0)) errs.push(`${label} ຂໍ້ ${i + 1}: ນ້ຳໜັກຕ້ອງຫຼາຍກວ່າ 0`);
  });
}
function validateConfig(cfg) {
  const errs = [];
  const forms = cfg.forms || [], ids = new Set();
  for (const f of forms) {
    if (!f.id || ids.has(f.id)) errs.push(`ຟອມ "${f.name}": ລະຫັດຊ້ຳ`);
    ids.add(f.id);
    if (!String(f.name || '').trim()) errs.push('ມີຟອມທີ່ບໍ່ມີຊື່');
    if (!FORM_KINDS[f.kind]) errs.push(`ຟອມ "${f.name}": ປະເພດບໍ່ຖືກ`);
    checkItems(f.items, `ຟອມ "${f.name}"`, errs, 1);
  }
  for (const [k, g] of Object.entries(cfg.groups || {})) {
    if (g.w.reduce((a, b) => a + Number(b), 0) !== 100) errs.push(`ກຸ່ມ ${g.name}: ນ້ຳໜັກ 4 ດ້ານ ລວມຕ້ອງ = 100`);
    if (Object.values(g.split).reduce((a, b) => a + Number(b), 0) !== 100) errs.push(`ກຸ່ມ ${g.name}: ສັດສ່ວນດ້ານ II ລວມຕ້ອງ = 100`);
    checkItems(g.iii, `ກຸ່ມ ${g.name} ດ້ານ III`, errs, 1);
    checkItems(g.iv, `ກຸ່ມ ${g.name} ດ້ານ IV`, errs, g.w[3] > 0 ? 1 : 0);
    const need = { sup: g.split.sup > 0, peer: g.split.peer > 0, team: g.split.sub > 0 };
    for (const kind of Object.keys(FORM_KINDS)) {
      const f = forms.find(x => x.id === (g.fs || {})[kind]);
      if (need[kind] && (!f || f.kind !== kind)) errs.push(`ກຸ່ມ ${g.name}: ຍັງບໍ່ໄດ້ເລືອກຟອມ "${FORM_KINDS[kind]}"`);
    }
  }
  return errs;
}

if (typeof module !== 'undefined') module.exports = { DEFAULT_CONFIG, GRADES, FORM_KINDS, wavg, round1, grade, gradeText, hasSub, score, effG, validateConfig };


/* ===== server.js ===== */
// ກົດລະບຽບ ແລະ ສິດທັງໝົດ ຢູ່ບ່ອນນີ້. ແລ່ນໄດ້ທັງ Apps Script, browser (ໂໝດທົດລອງ) ແລະ node tests.
// store = {load, save(db, tables), hash, now, uuid, lock(fn)}
const SC = typeof require !== 'undefined' && typeof module !== 'undefined'
  ? require('./scoring.js') : { DEFAULT_CONFIG, score, hasSub, validateConfig, wavg, round1, effG };
const TABLES = ['staff', 'rounds', 'kpi', 'peers', 'answers', 'sessions', 'results', 'roles'];
const ROUND_FLOW = { setup: ['eval'], eval: ['setup', 'closed'], closed: ['eval', 'published'], published: ['closed'] };
// ສິດທີ່ Admin ກຳນົດໃຫ້ແຕ່ລະບົດບາດໄດ້. ADMIN ມີທຸກສິດ ແລະ ແກ້ໄຂບໍ່ໄດ້.
const PERMS = ['staff', 'roles', 'round', 'peers', 'config', 'kpiReview', 'progress', 'results'];
const DEFAULT_ROLES = [
  { code: 'ADMIN', name: 'ຜູ້ດູແລລະບົບ (Admin)', perms: PERMS.slice() },
  { code: 'HR', name: 'HR', perms: PERMS.filter(p => p !== 'roles') },
  { code: 'PRESIDENT', name: 'ປະທານ', perms: [] }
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
  // ບໍ່ມີຂັ້ນກວດ KPI ແລ້ວ: KPI ທີ່ຄ້າງຢູ່ຂັ້ນກວດເກົ່າ (HR/ຮັບຮູ້/ຜູ້ອະນຸມັດ/ປະທານ) ຖືວ່າອະນຸມັດແລ້ວ
  for (const k of db.kpi) if (['hr', 'ack', 'appr', 'pres'].includes(k.status)) { k.status = 'ok'; X.ch.add('kpi'); }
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
  for (const k of ['orgName', 'iTemplate']) if (saved[k] != null) d[k] = saved[k];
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
  X.owner = e => { const r = X.openRound() || db.rounds[db.rounds.length - 1]; return (r && e && evaluators(X, r, e, 1)[0]) || ''; };   // ຜູ້ທີ່ HR ມອບໄຟລ໌ KPI ຂອງຄົນນີ້ໃຫ້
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
// ດ້ານ II/III/IV ຕາມໄຟລ໌ KPI ຂອງແຕ່ລະຄົນ (ຖ້າມີ): ex = {w:[I,II,III,IV], ii:{sup,sub,peer,sac}, iii:[{t,u,tg,w}], iv:[...]}. ບໍ່ມີ/ຜິດ → ໃຊ້ຄ່າຂອງກຸ່ມ
function cleanEx(e, ex, w0) {
  if (!ex || typeof ex !== 'object') return undefined;
  const items = (a, n, zero) => {
    if (!Array.isArray(a) || !a.length) return undefined;
    if (a.length > 30) throw E(e.name + ': ດ້ານ ' + n + ' ເກີນ 30 ຂໍ້');
    const L = a.map(it => ({ n: it && it.n != null && Number.isFinite(Number(it.n)) ? Number(it.n) : undefined, t: String((it && it.t) || '').trim().slice(0, 300), u: String((it && it.u) || '%').trim().slice(0, 20) || '%', tg: String(it && it.tg != null ? it.tg : '').trim().slice(0, 300), w: Math.round(Number(it && it.w) * 100) / 100 }));
    if (!L.every(o => o.t && o.w >= 0 && o.w <= 100) || !(zero || L.reduce((s, o) => s + o.w, 0) > 0)) throw E(e.name + ': ຂໍ້ ດ້ານ ' + n + ' ບໍ່ຖືກ');
    return L;
  };
  const out = {};
  const w = Array.isArray(ex.w) && ex.w.length === 4 ? ex.w.map(Number) : null;
  if (w && w[0] === w0 && w.every(v => v >= 0) && Math.abs(w.reduce((s, v) => s + v, 0) - 100) <= 0.01) out.w = w;
  if (ex.ii && typeof ex.ii === 'object') {
    const p = {}; let t = 0;
    for (const k of ['sup', 'sub', 'peer', 'sac']) { const v = Number(ex.ii[k]) || 0; if (v < 0) throw E(e.name + ': ດ້ານ II ບໍ່ຖືກ'); p[k] = v; t += v; }
    if (t > 0) out.split = Object.fromEntries(Object.entries(p).map(([k, v]) => [k, Math.round(v / t * 10000) / 100]));
  }
  const iii = items(ex.iii, 'III'), iv = items(ex.iv, 'IV');
  if (iii) out.iii = iii;
  if (iv) out.iv = iv;
  const iv0 = items(ex.iv0, 'IV', true);   // ດ້ານ IV ທີ່ໄຟລ໌ໃຫ້ 0% — ສະແດງໃຫ້ເຫັນຄືກັບ Excel ແຕ່ບໍ່ນັບຄະແນນ
  if (iv0) out.iv0 = iv0.map(o => Object.assign(o, { w: 0 }));
  const rows = items(ex.iiRows, 'II');   // ແຖວດ້ານ II ຕາມ Excel (k = sup/sub/peer/sac) ສຳລັບສະແດງໃນຟອມ
  if (rows) out.iiRows = rows.map((o, i) => Object.assign(o, { k: ['sup', 'sub', 'peer', 'sac'].includes(ex.iiRows[i].k) ? ex.iiRows[i].k : '' }));
  return Object.keys(out).length ? out : undefined;
}
// HR ອັບໂຫລດໄຟລ໌ KPI ລາຍຄົນ (ດ້ານ I) → ໃຊ້ໄດ້ທັນທີ, ບໍ່ມີຂັ້ນຕັ້ງ/ສົ່ງ/ກວດ. list = [{emp, items:[{t, target, w}]}]; ຜິດ 1 ຄົນ = ບໍ່ບັນທຶກທັງໝົດ
function kpiUpload(X, u, req) {
  X.need(X.can(u, 'kpiReview') || X.can(u, 'peers'));   // ຄົນມອບໝາຍຟອມ ອັບໂຫລດ KPI ໄດ້ນຳ (owner 2026-12-17)
  const r = X.openRound();
  if (!r) throw E('ບໍ່ມີຮອບປະເມີນທີ່ເປີດຢູ່');
  const list = req.list;
  if (!Array.isArray(list) || !list.length) throw E('ບໍ່ມີໄຟລ໌ KPI ໃຫ້ບັນທຶກ');
  const seen = new Set(), out = list.map(x => {
    const e = X.by(x && x.emp);
    if (!X.evaluated(e)) throw E('ບໍ່ພົບພະນັກງານທີ່ຖືກປະເມີນ: ' + ((x && x.emp) || '?'));
    if (seen.has(e.code)) throw E(e.name + ': ມີ 2 ໄຟລ໌'); seen.add(e.code);
    if (X.subAns(r.id, 1, e.code).length) throw E(e.name + ': ຟອມປະເມີນລວມສົ່ງແລ້ວ — ຕ້ອງເປີດຄືນຟອມນັ້ນກ່ອນ');
    const items = x.items;
    if (!Array.isArray(items) || !items.length || items.length > 30) throw E(e.name + ': ຕ້ອງມີຕົວຊີ້ວັດ 1–30 ຂໍ້');
    const clean = items.map(it => {
      const t = String(it.t || '').trim().slice(0, 300), w = Math.round(Number(it.w) * 100) / 100;
      if (!t || !(w > 0 && w <= 100)) throw E(e.name + ': ຕົວຊີ້ວັດ ຫຼື ນ້ຳໜັກບໍ່ຖືກ');
      return { n: it.n != null && Number.isFinite(Number(it.n)) ? Number(it.n) : undefined, t, u: String(it.u || '').trim().slice(0, 20), target: String(it.target || '').trim().slice(0, 300), w };
    });
    const ex = cleanEx(e, x.ex, X.cfg.groups[e.group].w[0]), need = X.cfg.groups[e.group].w[0], sum = Math.round(clean.reduce((s, it) => s + it.w, 0) * 100) / 100;
    if (Math.abs(sum - need) > 0.01) throw E(`${e.name}: ນ້ຳໜັກດ້ານ I ລວມ ${sum}% — ກຸ່ມ ${X.cfg.groups[e.group].name} ຕ້ອງ = ${need}%`);
    return { e, clean, ex, file: String(x.file || '').trim() };
  });
  for (const { e, clean, ex, file } of out) {
    const k = X.kpi(r.id, e.code), h = { at: X.now, by: u.code, act: 'HR ອັບໂຫລດ', msg: String(file || req.file || '').slice(0, 120) };   // ຊື່ໄຟລ໌ທີ່ອັບໂຫລດ → ສະແດງໃນໜ້າມອບໝາຍ
    if (ex && k && k.ex && k.ex.peerHR != null) ex.peerHR = k.ex.peerHR;   // ຄະແນນເພື່ອນທີ່ HR ກອກ ບໍ່ຫາຍເວລາອັບໂຫລດໄຟລ໌ໃໝ່
    if (k) Object.assign(k, { items: clean, ex, status: 'ok', hist: (k.hist || []).concat(h) });
    else X.db.kpi.push({ id: X.store.uuid(), round: r.id, emp: e.code, items: clean, ex, status: 'ok', hist: [h] });
  }
  X.ch.add('kpi');
}

// ---------- answers ----------
// ໃຜກອກຟອມ f ກ່ຽວກັບ e: ແຖວທີ່ Admin ເລືອກເອງ (ຕາຕະລາງ peers ມີຖັນ form; ຫວ່າງ = ຟອມ 3) ຊະນະ, ບໍ່ດັ່ງນັ້ນໃຊ້ຕາມໂຄງສ້າງ
const ovId = e => 'overall:' + e.group;                  // ໄຟລ໌ KPI_<ກຸ່ມ>_2026 ຂອງຄົນນີ້
const defaultFormId = (X, e, form) => (form === 1 ? ovId(e) : ((X.cfg.groups[e.group] || {}).fs || {})[FORM_KIND[form]]);
// [{by, fid}] — ຜູ້ປະເມີນ 1 ຄົນ ກອກໄດ້ຫຼາຍຟອມກ່ຽວກັບຄົນດຽວກັນ: ແຕ່ລະຄູ່ (ຜູ້ປະເມີນ, ຟອມ) ເປັນ 1 ລາຍການ.
// ມີແຕ່ທີ່ HR ມອບໝາຍເທົ່ານັ້ນ (ຍັງບໍ່ມີຜັງອົງກອນ — ບໍ່ເອົາຕາມຫົວໜ້າ/ລູກນ້ອງ). ແຖວເພື່ອນທີ່ແບ່ງອັດຕະໂນມັດແບບເກົ່າ (ບໍ່ມີລະຫັດຟອມ) ບໍ່ນັບ
function pairsOf(X, r, e, f) {
  const rows = X.db.peers.filter(p => p.round === r.id && p.emp === e.code && (p.form || 3) === f && (f !== 3 || p.fid)), out = [], seen = new Set();
  const add = (by, fid) => { const k = by + '|' + fid; if (!seen.has(k)) { seen.add(k); out.push({ by, fid }); } };
  for (const p of rows) add(p.by, f === 1 ? ovId(e) : (p.fid && X.cfg.forms.some(x => x.id === p.fid) ? p.fid : defaultFormId(X, e, f)));
  return out;
}
const evaluators = (X, r, e, f) => [...new Set(pairsOf(X, r, e, f).map(p => p.by))];
// ຄຳຕອບຂອງຟອມ 2–4 ນັບໄດ້ ກໍຕໍ່ເມື່ອຟອມນັ້ນຍັງຢູ່ໃນຄັງ ແລະ ຍັງມອບໝາຍໃຫ້ຜູ້ກອກຢູ່ (ຟອມທີ່ລຶບແລ້ວ ຫຼື ມອບໝາຍຖືກເອົາອອກ → ຄຳຕອບເກົ່າບໍ່ນັບ, ບໍ່ສະແດງ)
function liveAns(X, a) {
  if (a.form === 1) return true;
  const e = X.by(a.emp), r = X.db.rounds.find(x => x.id === a.round);
  return !!(e && r && pairsOf(X, r, e, a.form).some(p => p.by === a.by && X.cfg.forms.some(f => f.id === p.fid) && (a.form !== 3 || p.fid === (a.ans || {}).f)));
}
function canEval(X, u, form, e, r) {
  return [1, 2, 3, 4].includes(form) && evaluators(X, r, e, form).includes(u.code);
}
function cleanAns(X, form, e, k, a, fid) {
  const g = SC.effG(X.cfg, e.group, k);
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
    return { i, iii: r100(a.iii, g.iii.length), iv: r100(a.iv || [], g.w[3] ? g.iv.length : 0), sac: g.split.sac ? r100([a.sac], 1)[0] : null, sup: (g.iiRows || []).some(r => r.k === 'sup') ? r100([a.sup], 1)[0] : null, str: txt(a.str), imp: txt(a.imp), cmt: txt(a.cmt) };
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
  if (form === 1 && (!k || k.status !== 'ok')) throw E('ຍັງບໍ່ມີ KPI ຂອງຄົນນີ້ — HR ຕ້ອງອັບໂຫລດໄຟລ໌ KPI ກ່ອນ');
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
// ຄະແນນລວມຂອງ 1 ຟອມທີ່ສົ່ງແລ້ວ (%, 1 ຕຳແໜ່ງ): ຟອມ 2–4 = ສະເລ່ຍຖ່ວງນ້ຳໜັກ; ຟອມ 1 = ຄະແນນລວມຕາມຟອມນີ້ຢ່າງດຽວ (I+II+III+IV, ດ້ານ II ມີແຕ່ຫົວໜ້າ+ເສຍສະຫຼະ ບໍ່ລວມຄະແນນເພື່ອນ — ແບ່ງນ້ຳໜັກຄືກັບຄິດຄະແນນລວມ)
function ansPct(X, a) {
  if (!a || a.status !== 'sub' || !a.ans) return null;
  const wv = (v, w) => { let s = 0, t = 0; (v || []).forEach((x, i) => { const k = Number(w[i]) || 0; s += (Number(x) || 0) * k; t += k; }); return t ? s / t : null; };
  const r1 = x => (x == null ? null : Math.round((x + 1e-9) * 10) / 10);
  if (a.form > 1) return r1(wv(a.ans.v, a.ans.w || []));
  const e = X.by(a.emp), k = e && X.kpi(a.round, a.emp);
  if (!e || !k) return null;
  const sc = SC.score(X.cfg, e.group, k.items, a.ans, [], [], [], Object.assign({}, k, { ex: Object.assign({}, k.ex, { peerHR: null }) }));
  return sc.total == null ? null : r1(sc.total);
}
// HR ກອກຄະແນນ "ເພື່ອນຮ່ວມງານ" ດ້ານ II ຂອງຄົນໜຶ່ງ (ເອົາຈາກຄະແນນສະເລ່ຍທີ່ເພື່ອນປະເມີນ); ວ່າງ = ລຶບ → ກັບໄປໃຊ້ສະເລ່ຍອັດຕະໂນມັດ
function peerSet(X, u, req) {
  X.need(X.can(u, 'progress'));
  const r = X.openRound();
  const one = (emp, val) => {
    const e = X.by(emp), k = r && e && X.kpi(r.id, e.code);
    if (!k || k.status !== 'ok') throw E('ຄົນນີ້ຍັງບໍ່ມີ KPI');
    if (!SC.effG(X.cfg, e.group, k).split.peer) throw E('ກຸ່ມນີ້ບໍ່ມີຄະແນນເພື່ອນຮ່ວມງານ');
    const raw = val == null ? '' : String(val).trim(), v = Math.round(Number(raw) * 10) / 10;
    if (raw !== '' && !(Number.isFinite(v) && v >= 0 && v <= 100)) throw E('ຄະແນນຕ້ອງຢູ່ລະຫວ່າງ 0–100');
    k.ex = Object.assign({}, k.ex);
    if (raw === '') delete k.ex.peerHR; else k.ex.peerHR = v;
  };
  for (const it of Array.isArray(req.list) ? req.list : [{ emp: req.emp, v: req.v }]) one(it.emp, it.v);   // list = ຫຼາຍຄົນພ້ອມກັນ
  X.ch.add('kpi');
}
// ລຶບຄຳຕອບຟອມ 2–4 ຂອງຮອບທີ່ເປີດຢູ່ ທີ່ບໍ່ມີຟອມ/ບໍ່ມີການມອບໝາຍແລ້ວ (liveAns = false) — ບໍ່ນັບຄະແນນຢູ່ແລ້ວ, ນີ້ແຕ່ເອົາອອກຈາກຖານຂໍ້ມູນ
const staleAns = (X, r) => X.db.answers.filter(a => a.round === r.id && !liveAns(X, a));
function answersPurge(X, u) {
  X.need(X.can(u, 'progress'));
  const r = X.openRound();
  if (!r) throw E('ບໍ່ມີຮອບປະເມີນທີ່ເປີດຢູ່');
  const gone = new Set(staleAns(X, r));
  X.db.answers = X.db.answers.filter(a => !gone.has(a)); X.ch.add('answers');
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
  const a2 = X.subAns(r.id, 2, e.code).filter(a => liveAns(X, a)), a3 = X.subAns(r.id, 3, e.code).filter(a => liveAns(X, a));
  const a4 = SC.hasSub(X.cfg, e.group) ? X.subAns(r.id, 4, e.code).filter(a => liveAns(X, a)) : [];
  const f1 = k && k.status === 'ok' ? latest(1) : null;
  const peerN = new Set(a3.map(a => a.by)).size, short = peerN < peerMin(X);   // ເພື່ອນປະເມີນຕ່ຳກວ່າຂັ້ນຕ່ຳ → ຄະແນນເພື່ອນບໍ່ຖືກນັບ (ຄິດ II ຈາກສ່ວນອື່ນ)
  const sc = SC.score(X.cfg, e.group, k ? k.items : [], f1, a2.map(a => a.ans), short ? [] : a3.map(a => a.ans), a4.map(a => a.ans), k);
  const pv = a3.map(a => SC.wavg(a.ans.v, a.ans.w)).filter(x => x != null);
  if (k && k.ex) { const g = SC.effG(X.cfg, e.group, k); sc.eg = { w: g.w, split: g.split, iii: g.iii, iv: g.iv, iiName: g.iiName, iiRows: g.iiRows, iv0: g.iv0 }; }
  sc.peerHR = k && k.ex && k.ex.peerHR != null ? k.ex.peerHR : null;
  Object.assign(sc, { peerAvg: pv.length ? SC.round1(pv.reduce((s, x) => s + x, 0) / pv.length) : null, peerMin: peerMin(X), peerShort: short });
  sc.n = { peer: peerN, sub: new Set(a4.map(a => a.by)).size };       // ນັບເປັນຈຳນວນຄົນ (ບໍ່ແມ່ນຈຳນວນຟອມ) ເພື່ອປົກປິດຊື່
  return Object.assign({ emp: e.code, name: e.name, dept: e.dept, group: e.group, round: r.id, items: k ? k.items : [], f1, few: {} }, sc);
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
      X.db.kpi.push({ id: X.store.uuid(), round: r.id, emp: k.emp, items: clone(k.items), ex: k.ex ? clone(k.ex) : undefined, status: 'ok', hist: [] });
    X.ch.add('kpi');
  }
}
// ເລີ່ມຮອບທີ່ເປີດຢູ່ໃໝ່: ລຶບການມອບໝາຍ, ຄຳຕອບ/ຄະແນນ ແລະ KPI ລາຍຄົນ ຂອງຮອບນີ້ທັງໝົດ (ກູ້ຄືນບໍ່ໄດ້).
// forms: ຄັງຟອມ + ຟອມຂອງແຕ່ລະກຸ່ມ ກັບເປັນຟອມ KPI 2026 ມາດຕະຖານ. ພະນັກງານ, ສິດ, ນ້ຳໜັກກຸ່ມ ບໍ່ແຕະ.
function roundReset(X, u, req) {
  X.need(X.can(u, 'round') && X.can(u, 'peers'));
  const r = X.openRound();
  if (!r) throw E('ບໍ່ມີຮອບປະເມີນທີ່ເປີດຢູ່');
  if (String(req.confirm || '').trim() !== r.name) throw E('ພິມຊື່ຮອບໃຫ້ຖືກ ເພື່ອຢືນຢັນການລຶບ');
  if (req.forms) {
    X.need(X.can(u, 'config'));
    const D = SC.DEFAULT_CONFIG, cfg = clone(X.cfg);
    cfg.forms = clone(D.forms);
    for (const [k, g] of Object.entries(cfg.groups)) if (D.groups[k]) g.fs = clone(D.groups[k].fs);
    const errs = SC.validateConfig(cfg);
    if (errs.length) throw E(errs.join('\n'));
    X.db.config = cfg; X.cfg = cfg; X.ch.add('config');
  }
  for (const t of ['peers', 'answers', 'kpi']) { X.db[t] = X.db[t].filter(x => x.round !== r.id); X.ch.add(t); }
}
function roundStatus(X, u, req) {
  X.need(X.can(u, 'round'));
  const r = X.db.rounds.find(x => x.id === req.id);
  if (!r) throw E('ບໍ່ພົບຮອບ');
  if (!(ROUND_FLOW[r.status] || []).includes(req.status)) throw E('ປ່ຽນສະຖານະແບບນີ້ບໍ່ໄດ້');
  if (r.status === 'closed' && req.status === 'eval' && X.openRound()) throw E('ມີຮອບອື່ນເປີດຢູ່');
  r.status = req.status; X.ch.add('rounds');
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
    code, name, group, dept: t(row.dept), div: t(row.div), pos: t(row.pos), sup: up(row.sup),
    roles: (Array.isArray(row.roles) ? row.roles : String(row.roles || '').split(/[,\s]+/)).map(x => String(x).toUpperCase()).filter(x => X.db.roles.some(r => r.code === x)),
    active: row.active !== false && row.active !== 'false'
  });
}
function checkStaff(list, roles) {
  const by = new Map(list.map(s => [s.code, s]));
  if (by.size !== list.length) throw E('ມີລະຫັດພະນັກງານຊ້ຳກັນ');
  for (const s of list) {
    if (s.sup) {
      if (s.sup === s.code) throw E(`${s.code}: ເລືອກຕົນເອງເປັນຫົວໜ້າບໍ່ໄດ້`);
      if (!by.has(s.sup)) throw E(`${s.code}: ບໍ່ພົບລະຫັດ ${s.sup}`);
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
  if (req.clear) {   // ລ້າງ PIN: ພະນັກງານຕັ້ງເອງຕອນເຂົ້າຄັ້ງໜ້າ (ບັນຊີມີບົດບາດ ຕ້ອງມີ PIN ສະເໝີ)
    if ((s.roles || []).length) throw E('ບັນຊີທີ່ມີບົດບາດ ຕ້ອງມີ PIN — ຕັ້ງ PIN ໃໝ່ແທນ');
    s.pin = '';
  } else {
    if (!/^\d{4,6}$/.test(String(req.pin || ''))) throw E('PIN ຕ້ອງເປັນຕົວເລກ 4–6 ຕົວ');
    s.pin = X.store.hash(String(req.pin));
  }
  s.fails = 0; s.lockUntil = 0;
  X.db.sessions = X.db.sessions.filter(x => x.code !== s.code);
  X.ch.add('staff'); X.ch.add('sessions');
}
// ພະນັກງານຕັ້ງ/ປ່ຽນ PIN ຂອງຕົນເອງ: ຍັງບໍ່ມີ PIN (ເຂົ້າຄັ້ງທຳອິດ) ບໍ່ຕ້ອງໃສ່ PIN ເກົ່າ. ອອກຈາກເຄື່ອງອື່ນ, ເຄື່ອງນີ້ຍັງຢູ່
function myPin(X, u, req) {
  if (u.pin && X.store.hash(String(req.old || '')) !== u.pin) throw E('PIN ເກົ່າບໍ່ຖືກ');
  if (!/^\d{4,6}$/.test(String(req.pin || ''))) throw E('PIN ຕ້ອງເປັນຕົວເລກ 4–6 ຕົວ');
  u.pin = X.store.hash(String(req.pin)); u.fails = 0; u.lockUntil = 0;
  X.db.sessions = X.db.sessions.filter(x => x.code !== u.code || x.t === req.t);
  X.ch.add('staff'); X.ch.add('sessions');
}
// ມອບໝາຍແບບງ່າຍ: ຕິກ "ໃຜຖືກປະເມີນ" + "ຟອມ (ຫຼາຍອັນ)" + "ຜູ້ປະເມີນ" ແລ້ວເພີ່ມທຸກຄູ່ພ້ອມກັນ (ຫຼື ເອົາອອກ). ບໍ່ແຕະລາຍການອື່ນ.
// req = {emps:[ລະຫັດ], fids:[ລະຫັດຟອມ | 'overall'], raters:[ລະຫັດ], remove?:true}
// ---------- ເລືອກຄົນປະເມີນເອງ (ຟອມດຽວ) ----------
// ທຸກຄົນເລືອກໄດ້ເອງວ່າຈະປະເມີນໃຜ ດ້ວຍຟອມເພື່ອນ (pickFid) ບໍ່ຈຳກັດຈຳນວນ. ຜູ້ຖືກປະເມີນບໍ່ເຫັນວ່າໃຜເລືອກ (ເຫັນແຕ່ HR).
// shortcut: ຟອມ ແລະ ຈຳນວນ ຂຽນຕາຍໄວ້ນີ້, ຖ້າ HR ຢາກປ່ຽນເອງ ຍ້າຍໄປໄວ້ໃນ config
// ຟອມ = ຟອມເພື່ອນຂອງກຸ່ມທຳອິດທີ່ໃຊ້ (ທຸກກຸ່ມໃຊ້ຟອມດຽວ); ບໍ່ຈຳກັດຈຳນວນຄົນທີ່ເລືອກ
const pickFid = X => { for (const g of Object.values(X.cfg.groups)) if (g.split.peer > 0 && X.cfg.forms.some(f => f.id === (g.fs || {}).peer)) return g.fs.peer; return ''; };
const peerMin = X => Number(X.cfg.peerMin) || 3;
const pickOf = (X, r, u) => X.db.peers.filter(p => p.round === r.id && p.self && p.by === u.code);
// ແຖວທີ່ HR ສ້າງໃໝ່ (evalAdd/evalImport) ຮັກສາເຄື່ອງໝາຍ self ຂອງແຖວເກົ່າທີ່ຄືກັນ ບໍ່ໃຫ້ການເລືອກຂອງພະນັກງານຫາຍ
function keepSelf(X, rows) {
  const k = p => [p.round, p.emp, p.by, p.form || 3, p.fid].join('|'), old = new Set(X.db.peers.filter(p => p.self).map(k));
  return rows.map(p => (old.has(k(p)) ? Object.assign(p, { self: 1 }) : p));
}
function pickSet(X, u, req) {
  const r = X.openRound();
  if (!r) throw E('ບໍ່ມີຮອບປະເມີນທີ່ເປີດຢູ່');
  const F = X.cfg.forms.find(f => f.id === pickFid(X));
  if (!F) throw E('ບໍ່ພົບຟອມ');
  const want = [...new Set((req.emps || []).map(String))];
  for (const c of want) {
    if (c === u.code) throw E('ປະເມີນຕົນເອງບໍ່ໄດ້');
    const e = X.by(c);
    if (!e || e.active === false || !X.evaluated(e)) throw E(`ບໍ່ພົບຜູ້ຖືກປະເມີນ ${c}`);
  }
  const sent = c => X.db.answers.some(a => a.round === r.id && a.form === 3 && a.emp === c && a.by === u.code && a.status === 'sub' && a.ans && a.ans.f === F.id);
  for (const p of pickOf(X, r, u)) if (!want.includes(p.emp) && sent(p.emp)) throw E(`${X.by(p.emp).name}: ສົ່ງຟອມແລ້ວ — ເອົາອອກບໍ່ໄດ້`);
  X.db.peers = X.db.peers.filter(p => !(p.round === r.id && p.self && p.by === u.code))
    .concat(want.map(c => ({ round: r.id, emp: c, by: u.code, form: 3, fid: F.id, self: 1 })));
  X.ch.add('peers');
}
function evalAdd(X, u, req) {
  X.need(X.can(u, 'peers'));
  const r = X.openRound();
  if (!r) throw E('ບໍ່ມີຮອບປະເມີນທີ່ເປີດຢູ່');
  const uniq = a => [...new Set((a || []).map(String))];
  const raters = uniq(req.raters), remove = !!req.remove, next = new Map(), regroup = new Map();
  // plan = ແຕ່ລະຄົນມີຟອມຂອງຕົນເອງ (ຜູ້ປະເມີນຊຸດດຽວກັນ); ບໍ່ມີ plan = ທຸກຄົນທີ່ເລືອກ ໃຊ້ຟອມຊຸດດຽວກັນ
  const plan = Array.isArray(req.plan);
  const jobs = plan ? req.plan.map(p => ({ emps: uniq(p && p.emp ? [p.emp] : []), fids: uniq(p && p.fids) })).filter(j => j.emps.length && j.fids.length)
    : [{ emps: uniq(req.emps), fids: uniq(req.fids) }];
  if (!raters.length || !jobs.length || jobs.some(j => !j.emps.length || !j.fids.length)) throw E('ກະລຸນາເລືອກຄົນຖືກປະເມີນ, ຟອມ ແລະ ຜູ້ປະເມີນ ໃຫ້ຄົບ');
  if (plan && new Set(jobs.map(j => j.emps[0])).size !== jobs.length) throw E('ມີຄົນຖືກປະເມີນຊ້ຳໃນລາຍການ');
  for (const c of raters) { const p = X.by(c); if (!p || p.active === false) throw E(`ບໍ່ພົບພະນັກງານ ${c}`); }
  for (const { emps, fids } of jobs) {
    for (const c of emps) if (!X.evaluated(X.by(c))) throw E(`${(X.by(c) || { name: c }).name}: ບໍ່ຖືກປະເມີນ (ບໍ່ມີກຸ່ມ KPI)`);
    const forms = fids.map(id => id.startsWith('overall') ? { id, num: 1 } : (() => { const F = X.cfg.forms.find(f => f.id === id); if (!F) throw E('ບໍ່ພົບຟອມ'); return { id, num: KIND_NUM[F.kind] }; })());
    // ຍັງບໍ່ມີຜັງອົງກອນ: HR ເລືອກໄດ້ເລີຍ. ໄຟລ໌ KPI_<ກຸ່ມ>_2026 ທີ່ຕິກ = ກຸ່ມຂອງຄົນນັ້ນ (ຕິກ 1 ໄຟລ໌ → ໃຊ້ກັບທຸກຄົນທີ່ເລືອກ;
    // ຕິກຫຼາຍໄຟລ໌ → ແຕ່ລະຄົນໄດ້ໄຟລ໌ຂອງກຸ່ມຕົນເອງ)
    const kpiFiles = forms.filter(f => f.num === 1 && f.id !== 'overall').map(f => f.id.slice(8));
    for (const g of kpiFiles) if (!X.cfg.groups[g]) throw E('ບໍ່ພົບໄຟລ໌ KPI');
    for (const eCode of emps) {
      const e = X.by(eCode);
      let grp = e.group;
      const hasK = !!X.kpi(r.id, e.code);   // ມີ KPI ລາຍຄົນແລ້ວ = ໃຊ້ໄຟລ໌ຂອງຕົນເອງ ສະເໝີ, ບໍ່ຍ້າຍກຸ່ມ
      if (hasK) { /* keep own group */ }
      else if (!remove && kpiFiles.length === 1) grp = kpiFiles[0];
      else if (kpiFiles.length > 1 && !kpiFiles.includes(e.group))
        throw E(`${e.name} ຢູ່ກຸ່ມ ${X.cfg.groups[e.group].name} — ບໍ່ມີໄຟລ໌ KPI ຂອງກຸ່ມນີ້ໃນທີ່ຕິກ. ຕິກໄຟລ໌ KPI ດຽວ ຫຼື ມອບໝາຍຄົນນີ້ແຍກ`);
      if (grp !== e.group) {
        if (X.kpi(r.id, e.code)) throw E(`${e.name}: ມີ KPI ໃນຮອບນີ້ແລ້ວ — ປ່ຽນໄປໃຊ້ໄຟລ໌ KPI ຂອງກຸ່ມອື່ນບໍ່ໄດ້`);
        regroup.set(e.code, grp);
      }
      const ovE = 'overall:' + grp;
      for (const num of new Set(forms.map(f => f.num))) {
        let list = pairsOf(X, r, e, num), hit = false;
        for (const F of forms.filter(f => f.num === num)) {
          const fidE = num === 1 ? ovE : F.id;
          if (num === 1 && F.id !== 'overall' && F.id !== fidE && !hasK) continue;                  // ຫຼາຍໄຟລ໌ KPI: ໄຟລ໌ຂອງກຸ່ມອື່ນ ບໍ່ແມ່ນຂອງຄົນນີ້
          hit = true;
          const mine = raters.filter(c => c !== e.code);                                   // ຕົນເອງບໍ່ປະເມີນຕົນເອງ — ຂ້າມ
          if (remove) list = list.filter(p => !(p.fid === fidE && mine.includes(p.by)));
          else {
            if (num === 1) {
              if (mine.length > 1) throw E('ປະເມີນລວມ ມີຜູ້ປະເມີນໄດ້ 1 ຄົນ');
              // ແທນຜູ້ປະເມີນລວມເກົ່າ — ບໍ່ໄດ້ຖ້າຄົນເກົ່າສົ່ງແລ້ວ (ຄະແນນເກົ່າຍັງຖືກນັບ) ຈົນກວ່າຈະເປີດຄືນຟອມນັ້ນ
              const gone = mine.length ? list.find(p => !mine.includes(p.by) && X.subAns(r.id, 1, e.code).some(a => a.by === p.by)) : null;
              if (gone) throw E(`${e.name}: ${(X.by(gone.by) || { name: gone.by }).name} ສົ່ງຟອມປະເມີນລວມແລ້ວ — ເປີດຄືນຟອມນັ້ນກ່ອນ (ຄວາມຄືບໜ້າ) ຈຶ່ງປ່ຽນຜູ້ປະເມີນໄດ້`);
              if (mine.length) list = mine.map(by => ({ by, fid: fidE }));
            }
            else for (const by of mine) if (!list.some(p => p.by === by && p.fid === fidE)) list.push({ by, fid: fidE });
          }
        }
        if (!hit) continue;
        if (list.length > 40) throw E('ເລືອກໄດ້ບໍ່ເກີນ 40 ລາຍການຕໍ່ຄົນ');
        next.set(e.code + '|' + num, { emp: e.code, num, list });
      }
    }
  }
  applyRegroup(X, regroup);
  X.db.peers = X.db.peers.filter(p => !(p.round === r.id && next.has(p.emp + '|' + (p.form || 3))))
    .concat(keepSelf(X, [...next.values()].flatMap(x => x.list.map(p => ({ round: r.id, emp: x.emp, by: p.by, form: x.num, fid: p.fid })))));
  X.ch.add('peers');
}
// ປ່ຽນກຸ່ມ KPI ຕາມໄຟລ໌ KPI ທີ່ HR ເລືອກ (ເອີ້ນຫຼັງກວດຄົບແລ້ວເທົ່ານັ້ນ)
function applyRegroup(X, regroup) {
  if (!regroup.size) return;
  for (const [code, g] of regroup) X.by(code).group = g;
  X.ch.add('staff');
}
// ນຳເຂົ້າຈາກ Excel/CSV: ແຕ່ລະແຖວ = ໜຶ່ງຄູ່ (ຄົນຖືກປະເມີນ, ຜູ້ປະເມີນ, ຟອມ). ຜິດ 1 ແຖວ = ບໍ່ບັນທຶກຫຍັງ.
// replace = ເລີ່ມໃໝ່ສຳລັບ (ຄົນ, ປະເພດຟອມ) ທີ່ມີໃນໄຟລ໌ (ບໍ່ແມ່ນ = ເພີ່ມຕໍ່ຈາກທີ່ມີ). req = {rows:[{emp, by, fid}], replace?}
function evalImport(X, u, req) {
  X.need(X.can(u, 'peers'));
  const r = X.openRound();
  if (!r) throw E('ບໍ່ມີຮອບປະເມີນທີ່ເປີດຢູ່');
  const rows = Array.isArray(req.rows) ? req.rows : [];
  if (!rows.length) throw E('ບໍ່ມີຂໍ້ມູນ');
  if (rows.length > 3000) throw E('ນຳເຂົ້າໄດ້ບໍ່ເກີນ 3000 ແຖວ');
  const groups = new Map(), regroup = new Map();
  rows.forEach((row, i) => {
    const ln = `ແຖວ ${i + 1}: `;
    const e = X.by(String(row.emp || '').trim().toUpperCase()), by = X.by(String(row.by || '').trim().toUpperCase());
    if (!X.evaluated(e)) throw E(ln + 'ຜູ້ຖືກປະເມີນບໍ່ຖືກ (ບໍ່ພົບ ຫຼື ບໍ່ມີກຸ່ມ KPI)');
    if (!by || by.active === false) throw E(ln + 'ບໍ່ພົບຜູ້ປະເມີນ');
    if (by.code === e.code) throw E(ln + 'ປະເມີນຕົນເອງບໍ່ໄດ້');
    let fid = String(row.fid || ''), num;
    if (fid.startsWith('overall')) {
      num = 1;
      const g = fid === 'overall' ? (regroup.get(e.code) || e.group) : fid.slice(8);
      if (!X.cfg.groups[g]) throw E(ln + 'ບໍ່ພົບໄຟລ໌ KPI');
      if ((regroup.get(e.code) || g) !== g) throw E(ln + `${e.name}: ມີໄຟລ໌ KPI 2 ກຸ່ມ — ຄົນໜຶ່ງໃຊ້ໄດ້ໄຟລ໌ KPI ດຽວ`);
      if (g !== e.group) {
        if (X.kpi(r.id, e.code)) throw E(ln + `${e.name}: ມີ KPI ໃນຮອບນີ້ແລ້ວ — ປ່ຽນໄປໃຊ້ໄຟລ໌ KPI ຂອງກຸ່ມອື່ນບໍ່ໄດ້`);
        regroup.set(e.code, g);
      }
      fid = 'overall:' + g;
    } else {
      const F = X.cfg.forms.find(f => f.id === fid);
      if (!F) throw E(ln + 'ບໍ່ພົບຟອມ');
      num = KIND_NUM[F.kind];
    }
    const key = e.code + '|' + num;
    if (!groups.has(key)) groups.set(key, { e, num, add: [] });
    groups.get(key).add.push({ by: by.code, fid });
  });
  const written = [];
  for (const g of groups.values()) {
    const list = req.replace ? [] : pairsOf(X, r, g.e, g.num);
    for (const p of g.add) if (!list.some(q => q.by === p.by && q.fid === p.fid)) list.push(p);
    if (g.num === 1 && new Set(list.map(p => p.by)).size > 1 && (req.replace || g.add.length)) {
      const only = new Set(g.add.map(p => p.by));
      if (only.size > 1) throw E(`${g.e.name}: ປະເມີນລວມ ມີຜູ້ປະເມີນໄດ້ 1 ຄົນ`);
      list.splice(0, list.length, ...g.add.slice(0, 1));                                        // 1 ຄົນ: ອັນໃໝ່ແທນອັນເກົ່າ
    }
    if (list.length > 40) throw E(`${g.e.name}: ເກີນ 40 ລາຍການ`);
    written.push({ emp: g.e.code, num: g.num, list });
  }
  applyRegroup(X, regroup);
  const has = new Set(written.map(w => w.emp + '|' + w.num));
  X.db.peers = X.db.peers.filter(p => !(p.round === r.id && has.has(p.emp + '|' + (p.form || 3))))
    .concat(keepSelf(X, written.flatMap(w => w.list.map(p => ({ round: r.id, emp: w.emp, by: p.by, form: w.num, fid: p.fid })))));
  X.ch.add('peers');
}
// ຫົວໜ້າ → ເລືອກພະນັກງານທີ່ຈະປະເມີນ → ເລືອກຟອມ. ຄົນທີ່ຕິກ ຈະມີຫົວໜ້າຄົນນີ້ (ປະເມີນລວມ + ຟອມຫົວໜ້າສາຍງານ); ຄົນທີ່ເຄີຍຢູ່ໃຕ້ ແລ້ວບໍ່ຕິກ = ເອົາອອກ
// req = {head, emps:[ລະຫັດ]}
function workHead(X, u, req) {
  X.need(X.can(u, 'staff'));   // ແກ້ແຕ່ຫົວໜ້າໃນລາຍຊື່ພະນັກງານ (ຄືກັບ staffSave)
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
  if (n.peerMin != null) { const v = Math.floor(Number(n.peerMin)); if (!(v >= 1 && v <= 50)) throw E('ຜູ້ປະເມີນເພື່ອນຂັ້ນຕ່ຳ ຕ້ອງ 1–50 ຄົນ'); cfg.peerMin = v; }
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
  if (full) Object.assign(p, { roles: s.roles || [], active: s.active !== false, hasPin: !!s.pin });
  return p;
}
function canSeeKpi(X, u, k) {
  const e = X.by(k.emp);
  if (!e) return false;
  return X.can(u, 'kpiReview') || X.can(u, 'peers') || X.can(u, 'results') || (k.emp === u.code && k.status === 'ok') || e.sup === u.code || X.owner(e) === u.code;
}
function duties(X, u, r) {
  const D = [];
  if (!r || !(r.status === 'setup' || r.status === 'eval')) return D;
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
  // ຄະແນນຂອງຕົນເອງ ເຫັນໄດ້ທັນທີ (ຊົ່ວຄາວ); ຂອງລູກນ້ອງ ເຫັນເມື່ອ HR ປະກາດຜົນແລ້ວ
  else if (r)
    results = evals.filter(e => e.code === u.code || (r.status === 'published' && (e.sup === u.code || X.owner(e) === u.code))).map(e => result(X, r, e));   // owner 2026-12-15: show peer/sub average from the 1st answer (no 1-rater hiding)
  const out = {
    me: Object.assign(pub(u, true), { perms: [...P], own: X.owner(u) }), staff: (full ? X.db.staff : X.active()).map(s => Object.assign(pub(s, full), { own: X.owner(s) })), config: X.cfg,
    roles: X.db.roles,
    rounds: X.db.rounds, round: r,
    kpi: r ? X.db.kpi.filter(k => k.round === r.id && canSeeKpi(X, u, k)) : [],
    duties: duties(X, u, r),
    answersMine: r ? X.db.answers.filter(a => a.round === r.id && a.by === u.code && liveAns(X, a)).map(a => Object.assign({}, a, { sc: ansPct(X, a) })) : [],
    results, hr: null,
    pick: { fid: pickFid(X), mine: r ? pickOf(X, r, u).map(p => p.emp) : [], got: r && X.evaluated(u) ? { n: result(X, r, u).n.peer, min: peerMin(X) } : null }
  };
  if (hr && r) {
    out.hr = {
      peers: X.db.peers.filter(p => p.round === r.id && (p.form || 3) === 3),
      assign: evals.map(e => {
        const f = {}, custom = {};
        for (const n of [1, 2, 3, 4]) { f[n] = evaluators(X, r, e, n); custom[n] = X.db.peers.some(p => p.round === r.id && p.emp === e.code && (p.form || 3) === n); }
        return { emp: e.code, f, custom };
      }),
      evals: evals.flatMap(e => [1, 2, 3, 4].flatMap(n => pairsOf(X, r, e, n).map(p => ({ emp: e.code, by: p.by, form: n, fid: p.fid })))),
      stale: P.has('progress') ? staleAns(X, r).length : 0,
      answers: !P.has('progress') ? [] : X.db.answers.filter(a => a.round === r.id && liveAns(X, a)).map(a => ({ id: a.id, form: a.form, fid: a.ans && a.ans.f, emp: a.emp, by: a.by, status: a.status, at: a.at, sc: P.has('results') ? ansPct(X, a) : undefined, pv: P.has('results') && a.form !== 1 && a.status === 'sub' && a.ans ? { v: a.ans.v, w: a.ans.w, note: a.ans.note } : undefined })),
      progress: evals.map(e => {
        const p3 = pairsOf(X, r, e, 3);
        const k = X.kpi(r.id, e.code);
        return {
          emp: e.code, kpi: k ? k.status : 'none',
          f1: X.subAns(r.id, 1, e.code).length > 0, f2: X.subAns(r.id, 2, e.code).some(a => liveAns(X, a)),
          f3: { done: X.subAns(r.id, 3, e.code).filter(a => liveAns(X, a)).length, of: p3.length },
          f4: SC.hasSub(X.cfg, e.group) ? { done: X.subAns(r.id, 4, e.code).filter(a => liveAns(X, a)).length, of: pairsOf(X, r, e, 4).length } : null,
          noSup: !evaluators(X, r, e, 1).length
        };
      })
    };
  }
  return out;
}

const ACTIONS = {
  boot: () => { }, logout, kpiUpload,
  answerSubmit, answerReopen, answersPurge, peerSet, staffSave, staffImport, setPin, myPin, roundCreate, roundStatus, roundReset, workHead, evalAdd, evalImport, pickSet, configSave, roleSave, roleDelete
};

if (typeof module !== 'undefined') module.exports = { handle };


/* ===== store-gas.js ===== */
// Store ສຳລັບ Apps Script: ແຕ່ລະຕາຕະລາງ = 1 tab. ອ່ານ/ຂຽນ ຕາມລຳດັບຖັນ (ແຖວ 1 = ຫົວຂໍ້ພາສາລາວ ໃຫ້ HR ອ່ານ).
const GS_TABS = {
  staff: ['ພະນັກງານ', ['code', 'name', 'dept', 'div', 'pos', 'group', 'sup', 'appr', 'roles', 'active', 'pin', 'fails', 'lockUntil'],
    ['ລະຫັດ', 'ຊື່ ແລະ ນາມສະກຸນ', 'ພະແນກ', 'ຝ່າຍ', 'ຕຳແໜ່ງ', 'ກຸ່ມ KPI', 'ຫົວໜ້າ (ລະຫັດ)', 'ຜູ້ອະນຸມັດ (ລະຫັດ)', 'ບົດບາດ', 'ໃຊ້ງານ', 'PIN (hash)', 'ຜິດ', 'ລັອກເຖິງ']],
  rounds: ['ຮອບ', ['id', 'name', 'status', 'at'], ['id', 'ຊື່ຮອບ', 'ສະຖານະ', 'ສ້າງເມື່ອ']],
  kpi: ['KPI', ['id', 'round', 'emp', 'items', 'status', 'hist', 'ex'], ['id', 'ຮອບ', 'ພະນັກງານ', 'ຕົວຊີ້ວັດ', 'ສະຖານະ', 'ປະຫວັດ', 'ດ້ານ II-IV ຕາມໄຟລ໌']],
  peers: ['ເພື່ອນ', ['round', 'emp', 'by', 'form', 'fid', 'self'], ['ຮອບ', 'ຜູ້ຖືກປະເມີນ', 'ຜູ້ປະເມີນ', 'ຟອມ (1-4)', 'ລະຫັດຟອມ', 'ເລືອກເອງ']],
  answers: ['ຄຳຕອບ', ['id', 'round', 'form', 'emp', 'by', 'ans', 'status', 'at'], ['id', 'ຮອບ', 'ຟອມ', 'ຜູ້ຖືກປະເມີນ', 'ຜູ້ປະເມີນ', 'ຄຳຕອບ', 'ສະຖານະ', 'ເວລາ']],
  sessions: ['sessions', ['t', 'code', 'exp'], ['token', 'ລະຫັດ', 'ໝົດອາຍຸ']],
  roles: ['ສິດ', ['code', 'name', 'perms'], ['ລະຫັດບົດບາດ', 'ຊື່ບົດບາດ', 'ສິດ']],
  results: ['ຜົນ', ['round', 'emp', 'name', 'dept', 'group', 'I', 'II', 'III', 'IV', 'total', 'grade'],
    ['ຮອບ', 'ລະຫັດ', 'ຊື່', 'ພະແນກ', 'ກຸ່ມ', 'ດ້ານ I', 'ດ້ານ II', 'ດ້ານ III', 'ດ້ານ IV', 'ລວມ %', 'ລະດັບ']]
};
const GS_JSON = ['roles', 'items', 'hist', 'ans', 'perms', 'ex'];
const GS_NUM = ['fails', 'lockUntil', 'at', 'form', 'exp', 'I', 'II', 'III', 'IV', 'total'];
const GS_CONFIG_TAB = 'ຕັ້ງຄ່າ';

function gsSheet(ss, name) { return ss.getSheetByName(name) || ss.insertSheet(name); }
function gsDecode(key, v) {
  if (key === 'ex') return v == null || v === '' ? undefined : JSON.parse(v);   // ແຖວເກົ່າບໍ່ມີຖັນນີ້ → undefined
  if (GS_JSON.includes(key)) return v === '' ? (key === 'ans' ? {} : []) : JSON.parse(v);
  if (GS_NUM.includes(key)) return v === '' || v == null ? null : Number(v);
  if (key === 'active') return String(v) !== 'false';
  return v == null ? '' : String(v);
}
function gsEncode(key, v) {
  if (key === 'ex') return v == null ? '' : JSON.stringify(v);
  if (GS_JSON.includes(key)) return JSON.stringify(v == null ? [] : v);
  if (v == null) return '';
  return key === 'active' ? String(v !== false) : String(v);
}

function gasStore() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const salt = PropertiesService.getScriptProperties().getProperty('KPI_SALT') || '';
  return {
    load() {
      const db = {};
      for (const [t, [name, keys]] of Object.entries(GS_TABS)) {
        const rows = gsSheet(ss, name).getDataRange().getValues().slice(1);
        db[t] = rows.filter(r => r[0] !== '').map(r => {
          const o = {}; keys.forEach((k, i) => { o[k] = gsDecode(k, r[i]); }); return o;
        });
      }
      const c = gsSheet(ss, GS_CONFIG_TAB).getRange(1, 1).getValue();
      db.config = c ? JSON.parse(c) : null;
      return db;
    },
    save(db, tables) {
      for (const t of tables) {
        if (t === 'config') { gsSheet(ss, GS_CONFIG_TAB).getRange(1, 1).setValue(JSON.stringify(db.config)); continue; }
        const [name, keys, heads] = GS_TABS[t], sh = gsSheet(ss, name);
        const values = [heads].concat(db[t].map(o => keys.map(k => gsEncode(k, o[k]))));
        sh.clearContents();
        sh.getRange(1, 1, values.length, keys.length).setNumberFormat('@').setValues(values);
      }
    },
    hash(s) {
      return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + s, Utilities.Charset.UTF_8)
        .map(b => ('0' + (b & 255).toString(16)).slice(-2)).join('');
    },
    now: () => Date.now(),
    uuid: () => Utilities.getUuid(),
    lock(fn) {
      const l = LockService.getScriptLock();
      l.waitLock(20000);
      try { return fn(); } finally { l.releaseLock(); }
    }
  };
}


/* ===== gas-main.js ===== */
// ຈຸດເຂົ້າຂອງ Apps Script web app
function doPost(e) {
  let out;
  try { out = handle(JSON.parse(e.postData.contents), gasStore()); }
  catch (err) { out = { ok: false, err: 'ຄຳຮ້ອງບໍ່ຖືກຕ້ອງ' }; }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}
function doGet() {
  return ContentService.createTextOutput(JSON.stringify({ ok: true, app: 'kpi', rev: 'manual-order-1' })).setMimeType(ContentService.MimeType.JSON);
}

// ແລ່ນ 1 ເທື່ອ ຫຼັງວາງໂຄ້ດ: ສ້າງ tabs, salt, ແລະ ບັນຊີ HR ທຳອິດ (PIN ສະແດງໃນ Execution log)
function setup() {
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('KPI_SALT')) props.setProperty('KPI_SALT', Utilities.getUuid());
  const st = gasStore(), db = st.load();
  if (!db.staff.length) {
    const pin = String(Math.floor(100000 + Math.random() * 900000));
    db.staff.push({ code: 'HR001', name: 'HR (ບັນຊີເລີ່ມຕົ້ນ)', dept: 'ບຸກຄະລາກອນ', div: '', pos: 'HR', group: '', sup: '', appr: '',
      roles: ['HR'], active: true, pin: st.hash(pin), fails: 0, lockUntil: 0 });
    Logger.log('ບັນຊີ HR ທຳອິດ: ລະຫັດ HR001  PIN ' + pin + '  (ປ່ຽນ PIN ຫຼັງເຂົ້າລະບົບ)');
  } else Logger.log('ມີພະນັກງານແລ້ວ ' + db.staff.length + ' ຄົນ — ບໍ່ໄດ້ສ້າງບັນຊີໃໝ່');
  if (!db.rounds.length) db.rounds.push({ id: 'R' + Date.now().toString(36), name: 'ປີ ' + new Date().getFullYear(), status: 'setup', at: Date.now() });
  st.save(db, Object.keys(GS_TABS));
}

// ລືມ PIN ຂອງ HR001: ແລ່ນ 1 ເທື່ອ ແລ້ວເບິ່ງ PIN ໃໝ່ໃນ Execution log (ຊ່ວຍປົດລັອກດ້ວຍ)
function resetHrPin() {
  const st = gasStore(), db = st.load(), u = db.staff.find(s => s.code === 'HR001');
  if (!u) { Logger.log('ບໍ່ພົບບັນຊີ HR001'); return; }
  const pin = String(Math.floor(100000 + Math.random() * 900000));
  Object.assign(u, { pin: st.hash(pin), fails: 0, lockUntil: 0 });
  st.save(db, ['staff']);
  Logger.log('PIN ໃໝ່ຂອງ HR001: ' + pin + '  (ປ່ຽນຫຼັງເຂົ້າລະບົບ)');
}
