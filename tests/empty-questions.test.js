// A form whose question set is empty (cleared) cannot be submitted until HR adds questions.
const assert = require('node:assert/strict');
const { handle } = require('../src/server.js');
const { memStore } = require('./helpers.js');
const store = memStore(); const tok = {};
for (const c of ['H01', 'HS1']) tok[c] = handle({ a: 'login', code: c, pin: '1234' }, store).token;
const as = c => (a, x) => handle(Object.assign({ a, t: tok[c] }, x || {}), store);
assert.equal(as('H01')('roundStatus', { id: 'R2026', status: 'eval' }).ok, true);
store.raw().config.questions.staff = [];
const r = as('HS1')('answerSubmit', { form: 2, emp: 'S01', ans: { q: [], s: [5, 5] } });
assert.equal(r.ok, false); assert.match(r.err, /ຍັງບໍ່ມີຄຳຖາມ/);
store.raw().config.questions.staff = ['x'];
assert.equal(as('HS1')('answerSubmit', { form: 2, emp: 'S01', ans: { q: [4], s: [5, 5] } }).ok, true);
console.log('empty-questions: all passed');
