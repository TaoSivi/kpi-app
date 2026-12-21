// the Sheets store must round-trip kpi.ex (it silently dropped it when the column was missing)
const assert = require('assert'), fs = require('fs');
const src = fs.readFileSync(__dirname + '/../src/store-gas.js', 'utf8');
const { GS_TABS, gsEncode, gsDecode } = new Function(src + '; return { GS_TABS, gsEncode, gsDecode };')();
assert.ok(GS_TABS.kpi[1].includes('ex'));
const ex = { w: [65, 15, 15, 5], iiRows: [{ n: 1, k: 'sup', t: 'x', u: '%', tg: '80%', w: 7 }] };
assert.deepEqual(gsDecode('ex', gsEncode('ex', ex)), ex);
assert.equal(gsEncode('ex', undefined), '');
assert.equal(gsDecode('ex', ''), undefined);
assert.equal(gsDecode('ex', undefined), undefined);   // old sheet rows have no 7th cell
console.log('gsstore: all passed');
