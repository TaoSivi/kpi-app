// ທຸກ <script> ໃນໄຟລ໌ທີ່ build ແລ້ວ ຕ້ອງ parse ຜ່ານ (ຊື່ຊ້ຳ = ໜ້າຂາວ)
const fs = require('fs'), path = require('path'), vm = require('vm');
const html = fs.readFileSync(path.join(__dirname, '../dist/index.html'), 'utf8');
const L = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
if (!L.length) throw new Error('no inline script');
L.forEach((m, i) => new vm.Script(m[1], { filename: 'inline-' + i }));
console.log('syntax ok', L.length);
