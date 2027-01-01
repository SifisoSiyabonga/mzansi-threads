// Checks the order email, using the real script and the real security rules on the local emulators.
//   node scripts/test-email.cjs     (while firebase emulators:start is running)
const assert = require('assert');
const { post, sent, memory } = require('./local-email.cjs');

const DOCS = 'http://127.0.0.1:8080/v1/projects/sibanyoni-rentals-app/databases/(default)/documents';
const s = (stringValue) => ({ stringValue });
const n = (integerValue) => ({ integerValue: String(integerValue) });
const map = (fields) => ({ mapValue: { fields } });
const json = { 'Content-Type': 'application/json' };

async function account(name) {
  const url = (action) => `http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:${action}?key=local`;
  const email = `${name.toLowerCase().replace(/\W/g, '')}${Date.now()}@example.com`;
  const password = 'local-test-only';
  const made = await (await fetch(url('signUp'), { method: 'POST', headers: json, body: JSON.stringify({ email, password }) })).json();
  await fetch(url('update'), { method: 'POST', headers: json, body: JSON.stringify({ idToken: made.idToken, displayName: name }) });
  const user = await (await fetch(url('signInWithPassword'), { method: 'POST', headers: json, body: JSON.stringify({ email, password, returnSecureToken: true }) })).json();
  return { email, id: user.localId, token: user.idToken };
}

/** Writes an order as the local database owner, so even odd orders can be tested. */
async function order(user, { email = user.email, name = 'Linen shirt', street = '1 Main St.', at = new Date() } = {}) {
  const id = 'test' + Math.random().toString(36).slice(2).padEnd(16, '0').slice(0, 16);
  const line = map({ name: s(name), colour: map({ name: s('Blue'), hex: s('#00f') }), size: s('M'), qty: n(2), price: n(250) });
  const address = map({ fullName: s('Sifiso Test'), street: s(street), suburb: s('Arcadia'), city: s('Pretoria'), province: s('Gauteng'), postalCode: s('0001') });
  const answer = await fetch(`${DOCS}/orders?documentId=${id}`, {
    method: 'POST', headers: { ...json, Authorization: 'Bearer owner' },
    body: JSON.stringify({ fields: { userId: s(user.id), email: s(email), items: { arrayValue: { values: [line] } }, subtotal: n(500), shipping: n(100), total: n(600), address, status: s('placed'), createdAt: { timestampValue: at.toISOString() } } }),
  });
  assert.ok(answer.ok, await answer.text());
  return id;
}

const ask = (orderId, token) => {
  const before = sent.length;
  const { ok } = post(JSON.stringify({ orderId, token }));
  return { ok, mails: sent.slice(before) };
};

(async () => {
  console.error = () => {};
  const sifiso = await account('Sifiso Test');
  const other = await account('Other Person');

  const mine = await order(sifiso);
  const first = ask(mine, sifiso.token);
  assert.equal(first.ok, true);
  assert.equal(first.mails[0].to, sifiso.email);
  for (const part of ['Thank you, Sifiso!', '2 × Linen shirt (Blue, size M): R5.00', 'Delivery: R1.00', 'Total: R6.00', '1 Main St, Arcadia, Pretoria', 'You have not been charged']) {
    assert.ok(first.mails[0].body.includes(part), `missing: ${part}\n${first.mails[0].body}`);
  }
  console.log('ok  sends the right email');

  assert.deepEqual(ask(mine, sifiso.token), { ok: true, mails: [] });
  console.log('ok  sends it only once');

  const theirs = await order(other);
  assert.deepEqual(ask(theirs, sifiso.token), { ok: false, mails: [] });
  assert.deepEqual(ask(theirs, 'not.a.token'), { ok: false, mails: [] });
  assert.deepEqual(ask(theirs, ''), { ok: false, mails: [] });
  assert.deepEqual(ask('../users/' + other.id, other.token), { ok: false, mails: [] });
  assert.equal(post('not json').ok, false);
  console.log('ok  refuses orders of other people, fake tokens and nonsense');

  const aimed = ask(await order(sifiso, { email: 'victim@example.com' }), sifiso.token);
  assert.equal(aimed.mails[0].to, sifiso.email);
  console.log('ok  ignores an email address written in the order');

  const spam = ask(await order(sifiso, { name: '<a href="https://evil.example">Win</a>', street: 'www.evil.example/x' }), sifiso.token).mails[0];
  assert.ok(!/evil\.example|<a href="https:\/\/evil/.test(spam.body + spam.htmlBody));
  console.log('ok  removes links from the text');

  assert.deepEqual(ask(await order(sifiso, { at: new Date(Date.now() - 31 * 60000) }), sifiso.token), { ok: false, mails: [] });
  console.log('ok  ignores old orders');

  memory.clear();
  const answers = [];
  for (let i = 0; i < 6; i++) answers.push(ask(await order(sifiso), sifiso.token).ok);
  assert.deepEqual(answers, [true, true, true, true, true, false]);
  console.log('ok  stops after 5 emails');
})().catch((error) => { console.log('FAILED', error.message); process.exit(1); });
