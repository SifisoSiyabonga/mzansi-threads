// A test copy of the email script for your own computer. It runs the real email/order-email.gs against the
// local emulators, and saves each email as a file instead of sending it.
//   node scripts/local-email.cjs     (while firebase emulators:start is running)
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');

const sent = [];
const memory = new Map();

/** Stand-ins for the Google services that the script uses. */
const google = {
  console,
  UrlFetchApp: {
    fetch(url, { headers = {} } = {}) {
      const local = url.replace('https://firestore.googleapis.com', 'http://127.0.0.1:8080');
      const args = ['-s', '-w', '\n%{http_code}', ...Object.entries(headers).flatMap(([k, v]) => ['-H', `${k}: ${v}`]), local];
      const answer = execFileSync('curl', args, { encoding: 'utf8' });
      const cut = answer.lastIndexOf('\n');
      return { getResponseCode: () => Number(answer.slice(cut + 1)), getContentText: () => answer.slice(0, cut) };
    },
  },
  Utilities: {
    base64DecodeWebSafe: (data) => Buffer.from(data, 'base64url'),
    newBlob: (bytes) => ({ getDataAsString: () => bytes.toString('utf8') }),
  },
  LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
  CacheService: { getScriptCache: () => ({ get: (key) => memory.get(key) ?? null, put: (key, value) => memory.set(key, value) }) },
  ContentService: {
    MimeType: { JSON: 'application/json' },
    createTextOutput: (content) => ({ content, setMimeType() { return this; } }),
  },
  MailApp: { sendEmail: (mail) => sent.push(mail) },
};

const script = vm.createContext(google);
vm.runInContext(fs.readFileSync(path.join(__dirname, '../email/order-email.gs'), 'utf8'), script);

const post = (body) => JSON.parse(script.doPost({ postData: { contents: body } }).content);
module.exports = { post, sent, memory, script };

if (require.main === module) {
  http.createServer((request, response) => {
    let body = '';
    request.on('data', (part) => (body += part)).on('end', () => {
      const before = sent.length;
      const answer = post(body);
      if (sent.length > before) {
        const mail = sent.at(-1);
        const file = path.join(os.tmpdir(), 'mzansi-order-email.html');
        fs.writeFileSync(file, '<!doctype html><meta charset="utf-8">' + mail.htmlBody);
        console.log(`Email to ${mail.to}: ${mail.subject}\n${mail.body}\nSaved as ${file}\n`);
      }
      response.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
      response.end(JSON.stringify(answer));
    });
  }).listen(5055, '127.0.0.1', () => console.log('Test emails on http://127.0.0.1:5055'));
}
