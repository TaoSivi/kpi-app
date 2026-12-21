// Ordinary staff without a PIN log in with their employee ID only; anyone with a role or a PIN still needs the PIN.
const assert = require('node:assert/strict');
const { handle } = require('../src/server.js');
const { memStore } = require('./helpers.js');
const store = memStore();
const login = (code, pin) => handle({ a: 'login', code, pin }, store);
const staff = store.raw().staff;
const row = c => staff.find(s => s.code === c);
Object.assign(row('S01'), { pin: '' });                       // plain staff, no PIN
Object.assign(row('H01'), { pin: '' });                       // HR role, no PIN
assert.equal(login('S01', '').ok, true);                      // ID only
assert.equal(login('s01', undefined).ok, true);               // case-insensitive, pin omitted
assert.equal(login('H01', '').ok, false); assert.match(login('H01', '').err, /ຕ້ອງມີ PIN/);   // roles always need a PIN
assert.equal(login('NOPE', '').ok, false);
// an account with a PIN: empty PIN is refused without counting as a failed try; wrong PIN counts and locks after 5
assert.equal(login('S02', '').ok, false); assert.match(login('S02', '').err, /ກະລຸນາໃສ່ PIN/);
for (let i = 0; i < 4; i++) assert.match(login('S02', '9999').err, /ບໍ່ຖືກ/);
assert.equal(login('S02', '1234').ok, true);                  // 4 wrong tries, then the right one still works
for (let i = 0; i < 5; i++) login('S02', '9999');
assert.match(login('S02', '1234').err, /15 ນາທີ/);
// first login: no PIN → staff sets their own (no old PIN); after that the PIN is required, and changing needs the old one
{
  const r = login('S01', ''), t = r.token, me = (a, x) => handle(Object.assign({ a, t }, x), store);
  assert.equal(r.boot.me.hasPin, false);
  assert.match(me('myPin', { pin: '12' }).err, /4–6/);
  const other = login('S01', '').token;                       // a second device
  assert.equal(me('myPin', { pin: '4321' }).ok, true);
  assert.match(me('myPin', {}).err, /PIN ເກົ່າ/);              // still logged in here (not NOAUTH)
  assert.match(handle({ a: 'myPin', t: other, pin: '1111' }, store).err, /ເຂົ້າລະບົບ/);   // other device logged out
  assert.match(login('S01', '').err, /ກະລຸນາໃສ່ PIN/);
  assert.equal(login('S01', '4321').ok, true);
  assert.match(me('myPin', { old: '0000', pin: '5555' }).err, /PIN ເກົ່າບໍ່ຖືກ/);
  assert.equal(me('myPin', { old: '4321', pin: '5555' }).ok, true);
  assert.equal(login('S01', '5555').ok, true);
  // HR clears a PIN → staff sets their own again at next login; role accounts can't be cleared
  store.raw().staff.find(s => s.code === 'H01').pin = store.hash('1234');
  const hr = login('H01', '1234').token, HR = x => handle(Object.assign({ a: 'setPin', t: hr }, x), store);
  assert.equal(HR({ code: 'S01', clear: true }).ok, true);
  assert.equal(login('S01', '').ok, true);
  assert.match(HR({ code: 'H01', clear: true }).err, /ບົດບາດ/);
}
console.log('login-id: all passed');
