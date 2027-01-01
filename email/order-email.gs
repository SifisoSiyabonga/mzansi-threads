/**
 * Mzansi Threads: emails a customer after they place an order.
 * This runs in Google Apps Script, and sends from the Gmail account that owns the script.
 *
 * The website sends an order number and the customer's sign-in token. Nothing else it says is trusted:
 *   - Firestore checks the token, and only shows customers their own orders.
 *   - The email goes to the address on the account, never to one written in the order.
 *   - Each order is emailed once, only when it is new, and each customer gets at most 5 emails in 6 hours.
 */
var SHOP = 'Mzansi Threads';
var SITE = 'https://mzansi-thread.web.app';
var ORDERS = 'https://firestore.googleapis.com/v1/projects/sibanyoni-rentals-app/databases/(default)/documents/orders/';
var EMAILS_PER_CUSTOMER = 5;
var NEW_FOR_MINUTES = 30;
var SIX_HOURS = 21600; // The longest Google lets a script remember something, in seconds.

function doPost(request) {
  var ok = false;
  try {
    var body = JSON.parse(request.postData.contents);
    ok = emailOrder(String(body.orderId), String(body.token));
  } catch (error) {
    console.error(error.message);
  }
  return ContentService.createTextOutput(JSON.stringify({ ok: ok })).setMimeType(ContentService.MimeType.JSON);
}

/** Run this once by hand: Google asks for permission, and you get a test email. */
function sendTest() {
  var order = {
    items: [{ name: 'White T-shirt', colour: 'White', size: 'M', qty: 2, price: 250 }],
    subtotal: 500, shipping: 100, total: 600,
    address: { fullName: 'Test Customer', street: '1 Example Street', suburb: 'Arcadia', city: 'Pretoria', province: 'Gauteng', postalCode: '0001' }
  };
  UrlFetchApp.fetch(SITE); // Makes Google ask for both permissions now.
  send(Session.getEffectiveUser().getEmail(), 'there', 'TEST00', order);
}

function emailOrder(orderId, token) {
  if (!/^[A-Za-z0-9]{10,40}$/.test(orderId) || token.length > 4000) return false;

  // Firestore refuses this when the token is fake, out of date, or belongs to someone else.
  var response = UrlFetchApp.fetch(ORDERS + orderId, { headers: { Authorization: 'Bearer ' + token }, muteHttpExceptions: true });
  if (response.getResponseCode() !== 200) return false;
  var order = plain({ mapValue: JSON.parse(response.getContentText()) });

  // Firestore accepted the token, so what it says about the customer is true.
  var customer = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(token.split('.')[1])).getDataAsString('UTF-8'));
  if (!customer.email || order.userId !== customer.user_id) return false;
  if (Date.now() - new Date(order.createdAt).getTime() > NEW_FOR_MINUTES * 60000) return false;

  // One at a time, so a double click can't send two emails.
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var memory = CacheService.getScriptCache();
    if (memory.get('order-' + orderId)) return true;
    var already = Number(memory.get('customer-' + order.userId) || 0);
    if (already >= EMAILS_PER_CUSTOMER) return false;

    send(customer.email, text(customer.name, 80).split(' ')[0] || 'there', orderId.slice(0, 6).toUpperCase(), order);
    memory.put('order-' + orderId, 'sent', SIX_HOURS);
    memory.put('customer-' + order.userId, String(already + 1), SIX_HOURS);
    return true;
  } finally {
    lock.releaseLock();
  }
}

function send(to, name, number, order) {
  var lines = order.items.slice(0, 30).map(function (item) {
    var colour = item.colour && item.colour.name ? item.colour.name : item.colour;
    return {
      what: Number(item.qty) + ' × ' + text(item.name, 60),
      detail: text(colour, 30) + ', size ' + text(item.size, 12),
      price: rand(item.qty * item.price)
    };
  });
  var a = order.address;
  var address = [a.fullName, a.street, a.suburb, a.city, a.province, a.postalCode]
    .map(function (part) { return text(part, 120); }).filter(String).join(', ');
  var delivery = order.shipping ? rand(order.shipping) : 'Free';
  var note = 'You have not been charged. We don’t take payment on the site yet.';

  var words = ['Thank you, ' + name + '! We got your order #' + number + '.', '']
    .concat(lines.map(function (l) { return l.what + ' (' + l.detail + '): ' + l.price; }))
    .concat(['Delivery: ' + delivery, 'Total: ' + rand(order.total), '', 'Delivering to: ' + address, '', note, 'Follow your order: ' + SITE + '/orders'])
    .join('\n');

  var cell = 'padding:12px 0;border-bottom:1px solid #e7dfd3;';
  var html =
    '<div style="background:#fbf8f3;padding:24px 12px;font-family:Arial,sans-serif;color:#1c1a17;font-size:16px;line-height:1.5">' +
    '<div style="max-width:520px;margin:0 auto;background:#ffffff;padding:28px;border-radius:12px">' +
    '<p style="margin:0 0 20px;font-size:20px;font-weight:bold">' + SHOP + '</p>' +
    '<h1 style="margin:0 0 6px;font-size:26px;line-height:1.2">Thank you, ' + html_(name) + '!</h1>' +
    '<p style="margin:0 0 20px">We got your order <strong>#' + number + '</strong>.</p>' +
    '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:16px">' +
    lines.map(function (l) {
      return '<tr><td style="' + cell + '">' + html_(l.what) + '<br><span style="color:#6f675d;font-size:14px">' + html_(l.detail) +
        '</span></td><td align="right" valign="top" style="' + cell + '">' + l.price + '</td></tr>';
    }).join('') +
    '<tr><td style="padding:12px 0 4px">Delivery</td><td align="right" style="padding:12px 0 4px">' + delivery + '</td></tr>' +
    '<tr><td style="font-weight:bold;font-size:18px">Total</td><td align="right" style="font-weight:bold;font-size:18px">' + rand(order.total) + '</td></tr></table>' +
    '<p style="margin:24px 0 4px;font-weight:bold">Delivering to</p><p style="margin:0 0 20px">' + html_(address) + '</p>' +
    '<p style="margin:0 0 24px;color:#6f675d">' + note + '</p>' +
    '<a href="' + SITE + '/orders" style="display:inline-block;background:#b4532e;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:999px;font-weight:bold">Follow your order</a>' +
    '</div></div>';

  MailApp.sendEmail({ to: to, subject: 'We got your order #' + number, body: words, htmlBody: html, name: SHOP });
}

function rand(cents) {
  return 'R' + (Number(cents) / 100).toFixed(2);
}

/** Keeps letters, numbers and simple marks only, so nobody can put a web link in the email. */
function text(value, longest) {
  return String(value == null ? '' : value).replace(/[^\p{L}\p{M}\p{N} ,'’&-]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, longest);
}

function html_(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** Turns Firestore's answer, like { stringValue: 'Pretoria' }, into plain values. */
function plain(value) {
  if ('mapValue' in value) {
    var result = {};
    Object.keys(value.mapValue.fields || {}).forEach(function (key) { result[key] = plain(value.mapValue.fields[key]); });
    return result;
  }
  if ('arrayValue' in value) return (value.arrayValue.values || []).map(plain);
  if ('integerValue' in value) return Number(value.integerValue);
  return value[Object.keys(value)[0]];
}
