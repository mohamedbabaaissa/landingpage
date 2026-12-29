// Runs the real order function and the real Code.gs against a simulated Google Sheet.
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import vm from 'node:vm';
import assert from 'node:assert/strict';

export const rows = [];
const cache = new Map();
const sheet = {
  getLastRow: () => rows.length, getMaxRows: () => 1000, insertRowsAfter() {}, setFrozenRows() {},
  appendRow: r => rows.push(r),
  getRange(row) {
    const range = { setNumberFormat: () => range, setFontWeight: () => range, setBackground: () => range,
      setFontColor: () => range, setDataValidation: () => range, setValues: v => { rows[row - 1] = v[0]; return range; } };
    return range;
  }
};
const gas = vm.createContext({
  console,
  SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheetByName: () => sheet }), flush() {} },
  PropertiesService: { getScriptProperties: () => ({ getProperty: () => 'test-secret' }) },
  LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
  CacheService: { getScriptCache: () => ({ get: k => cache.get(k) ?? null, put: (k, v) => cache.set(k, v) }) },
  Utilities: { formatDate: d => d.toISOString().slice(0, 10).replaceAll('-', ''), getUuid: randomUUID },
  ContentService: { MimeType: {}, createTextOutput: t => ({ setMimeType() { return this; }, text: t }) }
});
vm.runInContext(readFileSync(new URL('../apps-script/Code.gs', import.meta.url), 'utf8'), gas);

export let mode = 'ok';
export const setMode = m => { mode = m; };
export const google = createServer(async (req, res) => {
  let body = ''; for await (const c of req) body += c;
  if (mode === 'down') { res.writeHead(500); return res.end('<html>error</html>'); }
  res.end(gas.doPost({ postData: { contents: body } }).text);
});

export async function start() {
  await new Promise(r => google.listen(0, r));
  process.env.SHEETS_WEBAPP_URL = `http://127.0.0.1:${google.address().port}`;
  process.env.ORDER_SECRET = 'test-secret';
}

if (process.argv[1]?.endsWith('e2e.mjs')) {
  await start();
  const { POST: handler } = await import('../api/order.js');
  const good = () => ({ product: 'mouse', fullName: 'Test Customer', phone: '+213 551 23 45 67', email: '', wilaya: 'Alger',
    commune: 'Kouba', address: '12 Rue des Tests, bâtiment B', website: '', elapsed: 9000, submissionId: randomUUID() });
  const send = async (body, headers = {}) => {
    const r = await handler(new Request('https://shop.test/api/order', { method: 'POST', headers, body: JSON.stringify(body) }));
    return { status: r.status, ...(await r.json()) };
  };
  const check = (name, fn) => { fn(); console.log('pass:', name); };

  const first = good(), a = await send(first);
  check('order saved as a row', () => { assert.equal(a.status, 200); assert.equal(rows.length, 2); assert.equal(rows[1][0], a.orderId); });
  check('columns in order, phone keeps its 0, status New', () => {
    assert.deepEqual(rows[0].length, 10);
    assert.deepEqual(Array.from(rows[1]).slice(2), ['Test Customer', '0551234567', '', 'Alger', 'Kouba', first.address, 'Attack Shark Wireless Mouse', 'New']);
  });
  const again = await send(first);
  check('retry does not duplicate', () => { assert.equal(again.orderId, a.orderId); assert.equal(rows.length, 2); });
  const f = await send({ ...good(), fullName: '=HYPERLINK("x")' });
  check('second order appends; formulas are neutralised', () => { assert.ok(f.ok); assert.equal(rows.length, 3); assert.ok(rows[2][2].startsWith("'=")); });
  for (const [name, patch, status] of [['bad phone', { phone: '12345' }, 422], ['missing wilaya', { wilaya: '' }, 422],
    ['unknown product', { product: 'x' }, 422], ['honeypot', { website: 'spam' }, 400], ['too fast', { elapsed: 100 }, 400]]) {
    const r = await send({ ...good(), ...patch });
    check(`rejects ${name}`, () => { assert.equal(r.status, status); assert.equal(rows.length, 3); });
  }
  const cross = await send(good(), { origin: 'https://evil.test' });
  check('rejects other websites', () => assert.equal(cross.status, 403));
  await send(good());
  const limited = await send(good());
  check('limits repeat orders per phone', () => assert.equal(limited.status, 429));
  setMode('down');
  const down = await send({ ...good(), phone: '0661234567' });
  check('Google failure is reported, not faked as success', () => { assert.equal(down.status, 502); assert.equal(down.ok, false); });
  setMode('ok'); process.env.ORDER_SECRET = 'wrong';
  const wrong = await send({ ...good(), phone: '0771234567' });
  check('wrong secret writes nothing', () => { assert.equal(wrong.ok, false); assert.equal(rows.length, 4); });
  google.close();
}
