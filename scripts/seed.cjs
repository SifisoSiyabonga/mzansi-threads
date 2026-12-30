// Puts the sample collection (src/app/data/catalog.json) into Firestore.
//   node scripts/seed.cjs local   -> the local emulator (firebase emulators:start)
//   node scripts/seed.cjs live    -> the real project, using the Firebase CLI's sign-in
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const PROJECT = 'sibanyoni-rentals-app';
const target = process.argv[2] || 'local';
const products = JSON.parse(fs.readFileSync(path.join(__dirname, '../src/app/data/catalog.json'), 'utf8'));

function value(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (Number.isInteger(v)) return { integerValue: String(v) };
  if (typeof v === 'number') return { doubleValue: v };
  if (typeof v === 'string') return { stringValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(value) } };
  return { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, value(x)])) } };
}

async function token() {
  if (target === 'local') return 'owner';
  const root = execSync('npm root -g').toString().trim();
  const auth = require(path.join(root, 'firebase-tools/lib/auth'));
  const { configstore } = require(path.join(root, 'firebase-tools/lib/configstore'));
  return (await auth.getAccessToken(configstore.get('tokens').refresh_token, [])).access_token;
}

(async () => {
  const base = target === 'local'
    ? `http://127.0.0.1:8080/v1/projects/${PROJECT}/databases/(default)/documents`
    : `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;
  const auth = { Authorization: 'Bearer ' + (await token()), 'Content-Type': 'application/json' };
  let ok = 0;
  const queue = [...products];
  const worker = async () => {
    while (queue.length) {
      const { id, ...data } = queue.shift();
      if (data.price > 500) throw new Error(`${id} costs more than R5`);
      const fields = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, value(v)]));
      fields.createdAt = { timestampValue: new Date().toISOString() };
      const res = await fetch(`${base}/products/${id}`, { method: 'PATCH', headers: auth, body: JSON.stringify({ fields }), signal: AbortSignal.timeout(30000) });
      if (!res.ok) throw new Error(`${id}: ${res.status} ${(await res.text()).slice(0, 200)}`);
      ok++;
    }
  };
  await Promise.all(Array.from({ length: 10 }, worker));
  console.log(`Added ${ok} products to ${target}.`);
})().catch((e) => { console.error('ERROR', e.message); process.exit(1); });
