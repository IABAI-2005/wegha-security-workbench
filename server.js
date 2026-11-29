const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = Number(process.env.PORT || 8000);
const ROOT = __dirname;
const INDEX_FILE = path.join(ROOT, 'WEGHA_UI_Prototype.html');
const APP_ROOT = path.join(ROOT, 'CryptoVault_AI');
const DATA_DIR = path.join(ROOT, 'data');
const HISTORY_FILE = path.join(DATA_DIR, 'operations.json');

fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(HISTORY_FILE)) fs.writeFileSync(HISTORY_FILE, '[]', 'utf8');

const algorithms = [
  { id: 'Caesar', family: 'classic', kind: 'cipher', description: 'Monoalphabetic substitution by a numeric shift.' },
  { id: 'Vigenere', family: 'classic', kind: 'cipher', description: 'Polyalphabetic substitution with a repeating keyword.' },
  { id: 'Affine', family: 'classic', kind: 'cipher', description: 'Substitution using E(x) = (a*x + b) mod 26.' },
  { id: 'Rail Fence', family: 'classic', kind: 'cipher', description: 'Classical transposition across a rail pattern.' },
  { id: 'Atbash', family: 'classic', kind: 'cipher', description: 'Reversed alphabet substitution.' },
  { id: 'AES-256-GCM', family: 'modern', kind: 'cipher', description: 'Authenticated encryption with a fresh salt and IV.' },
  { id: 'AES-256-CBC-HMAC', family: 'modern', kind: 'cipher', description: 'Encrypt-then-MAC using AES-CBC and HMAC-SHA256.' },
  { id: 'RSA-OAEP', family: 'modern', kind: 'cipher', description: 'Public-key encryption using RSA-OAEP with SHA-256.' },
  { id: 'SHA-256', family: 'modern', kind: 'hash', description: '256-bit cryptographic digest.' },
  { id: 'SHA-512', family: 'modern', kind: 'hash', description: '512-bit cryptographic digest.' },
  { id: 'HMAC-SHA256', family: 'modern', kind: 'mac', description: 'Keyed message authentication code.' },
];

function json(res, status, body) {
  const data = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  });
  res.end(data);
}

function fail(res, status, message) { json(res, status, { ok: false, error: message }); }

function readHistory() {
  try { return JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf8')); } catch { return []; }
}

function writeHistory(items) {
  fs.writeFileSync(HISTORY_FILE, JSON.stringify(items.slice(-100), null, 2), 'utf8');
}

function audit(entry) {
  const items = readHistory();
  items.push({ id: `OP-${Date.now()}`, timestamp: new Date().toISOString(), ...entry });
  writeHistory(items);
}

function b64(value) { return Buffer.from(value).toString('base64url'); }
function unb64(value) { return Buffer.from(value, 'base64url'); }
function text(value) { return Buffer.from(String(value), 'utf8'); }
function required(value, label) {
  if (value === undefined || value === null || String(value).length === 0) throw new Error(`${label} is required`);
  return String(value);
}

function shiftChar(ch, amount) {
  const code = ch.charCodeAt(0);
  const base = code >= 97 && code <= 122 ? 97 : code >= 65 && code <= 90 ? 65 : null;
  return base === null ? ch : String.fromCharCode((code - base + amount + 26 * 100) % 26 + base);
}

function caesar(input, shift) { return [...input].map(ch => shiftChar(ch, shift)).join(''); }

function vigenere(input, key, decrypt) {
  const letters = [...required(key, 'Vigenere key')].filter(c => /[a-z]/i.test(c)).map(c => c.toUpperCase().charCodeAt(0) - 65);
  if (!letters.length) throw new Error('Vigenere key must contain letters');
  let index = 0;
  return [...input].map(ch => {
    if (!/[a-z]/i.test(ch)) return ch;
    const amount = (decrypt ? -1 : 1) * letters[index++ % letters.length];
    return shiftChar(ch, amount);
  }).join('');
}

function modInverse(a, m) {
  a = ((a % m) + m) % m;
  for (let x = 1; x < m; x++) if ((a * x) % m === 1) return x;
  return null;
}

function affine(input, key, decrypt) {
  const parts = String(key).split(',').map(v => Number(v.trim()));
  if (parts.length !== 2 || !parts.every(Number.isInteger)) throw new Error('Affine key must be in the form a,b (example: 5,8)');
  const [a, b] = parts; const inv = modInverse(a, 26);
  if (inv === null) throw new Error('Affine a must be coprime with 26 (examples: 1,3,5,7,9,11,15,17,19,21,23,25)');
  return [...input].map(ch => {
    if (!/[a-z]/i.test(ch)) return ch;
    const base = ch === ch.toUpperCase() ? 65 : 97;
    const x = ch.charCodeAt(0) - base;
    const y = decrypt ? inv * (x - b) : a * x + b;
    return String.fromCharCode(((y % 26) + 26) % 26 + base);
  }).join('');
}

function railFence(input, rails, decrypt) {
  rails = Number(rails);
  if (!Number.isInteger(rails) || rails < 2) throw new Error('Rail Fence key must be an integer greater than 1');
  if (rails >= input.length) return input;
  const pattern = []; let row = 0; let direction = 1;
  for (let i = 0; i < input.length; i++) { pattern.push(row); if (row === 0) direction = 1; if (row === rails - 1) direction = -1; row += direction; }
  if (!decrypt) { const rows = Array.from({ length: rails }, () => []); [...input].forEach((ch, i) => rows[pattern[i]].push(ch)); return rows.flat().join(''); }
  const rows = Array.from({ length: rails }, () => []); let index = 0;
  for (let r = 0; r < rails; r++) for (let i = 0; i < pattern.length; i++) if (pattern[i] === r) rows[r].push(input[index++]);
  return pattern.map(r => rows[r].shift()).join('');
}

function classic(input, algorithm, key, decrypt) {
  if (algorithm === 'Caesar') return caesar(input, Number(required(key, 'Caesar key')) * (decrypt ? -1 : 1));
  if (algorithm === 'Vigenere') return vigenere(input, key, decrypt);
  if (algorithm === 'Affine') return affine(input, key, decrypt);
  if (algorithm === 'Rail Fence') return railFence(input, key, decrypt);
  if (algorithm === 'Atbash') return [...input].map(ch => /[a-z]/i.test(ch) ? shiftChar(ch, 25 - 2 * ((ch.toUpperCase().charCodeAt(0) - 65))) : ch).join('');
  throw new Error(`Unsupported classic algorithm: ${algorithm}`);
}

function derive(passphrase, salt, bytes) { return crypto.scryptSync(text(passphrase), salt, bytes, { N: 16384, r: 8, p: 1 }); }

function aesGcmEncrypt(input, passphrase) {
  const salt = crypto.randomBytes(16); const iv = crypto.randomBytes(12); const key = derive(passphrase, salt, 32);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv); const ciphertext = Buffer.concat([cipher.update(text(input)), cipher.final()]);
  return `v1.gcm.${b64(salt)}.${b64(iv)}.${b64(cipher.getAuthTag())}.${b64(ciphertext)}`;
}

function aesGcmDecrypt(payload, passphrase) {
  const [version, mode, saltB64, ivB64, tagB64, cipherB64] = String(payload).split('.');
  if (version !== 'v1' || mode !== 'gcm' || !cipherB64) throw new Error('Invalid AES-GCM payload');
  const decipher = crypto.createDecipheriv('aes-256-gcm', derive(passphrase, unb64(saltB64), 32), unb64(ivB64));
  decipher.setAuthTag(unb64(tagB64));
  return Buffer.concat([decipher.update(unb64(cipherB64)), decipher.final()]).toString('utf8');
}

function aesCbcHmacEncrypt(input, passphrase) {
  const salt = crypto.randomBytes(16); const iv = crypto.randomBytes(16); const material = derive(passphrase, salt, 64);
  const cipher = crypto.createCipheriv('aes-256-cbc', material.subarray(0, 32), iv); const ciphertext = Buffer.concat([cipher.update(text(input)), cipher.final()]);
  const tag = crypto.createHmac('sha256', material.subarray(32)).update(Buffer.concat([salt, iv, ciphertext])).digest();
  return `v1.cbc-hmac.${b64(salt)}.${b64(iv)}.${b64(tag)}.${b64(ciphertext)}`;
}

function aesCbcHmacDecrypt(payload, passphrase) {
  const [version, mode, saltB64, ivB64, tagB64, cipherB64] = String(payload).split('.');
  if (version !== 'v1' || mode !== 'cbc-hmac' || !cipherB64) throw new Error('Invalid AES-CBC-HMAC payload');
  const salt = unb64(saltB64); const iv = unb64(ivB64); const ciphertext = unb64(cipherB64); const material = derive(passphrase, salt, 64);
  const expected = crypto.createHmac('sha256', material.subarray(32)).update(Buffer.concat([salt, iv, ciphertext])).digest();
  const actual = unb64(tagB64); if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) throw new Error('Authentication failed: payload was changed or the key is wrong');
  const decipher = crypto.createDecipheriv('aes-256-cbc', material.subarray(0, 32), iv);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
}

function modern(input, algorithm, key, decrypt) {
  if (algorithm === 'AES-256-GCM') return decrypt ? aesGcmDecrypt(input, required(key, 'passphrase')) : aesGcmEncrypt(input, required(key, 'passphrase'));
  if (algorithm === 'AES-256-CBC-HMAC') return decrypt ? aesCbcHmacDecrypt(input, required(key, 'passphrase')) : aesCbcHmacEncrypt(input, required(key, 'passphrase'));
  if (algorithm === 'RSA-OAEP') {
    const buffer = text(input);
    return decrypt
      ? crypto.privateDecrypt({ key: required(key, 'RSA private key'), oaepHash: 'sha256', padding: crypto.constants.RSA_PKCS1_OAEP_PADDING }, Buffer.from(input, 'base64url')).toString('utf8')
      : crypto.publicEncrypt({ key: required(key, 'RSA public key'), oaepHash: 'sha256', padding: crypto.constants.RSA_PKCS1_OAEP_PADDING }, buffer).toString('base64url');
  }
  throw new Error(`Unsupported modern encryption algorithm: ${algorithm}`);
}

function digest(input, algorithm, key) {
  if (algorithm === 'HMAC-SHA256') return crypto.createHmac('sha256', text(required(key, 'HMAC secret'))).update(text(input)).digest('hex');
  return crypto.createHash(algorithm.toLowerCase()).update(text(input)).digest('hex');
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let raw = ''; req.on('data', chunk => { raw += chunk; if (raw.length > 2_000_000) req.destroy(); });
    req.on('end', () => { try { resolve(raw ? JSON.parse(raw) : {}); } catch { reject(new Error('Request body must be valid JSON')); } });
    req.on('error', reject);
  });
}

function analyzeCipher(ciphertext) {
  const letters = [...ciphertext.toUpperCase()].filter(c => /[A-Z]/.test(c));
  const counts = Object.fromEntries([...new Set(letters)].map(ch => [ch, letters.filter(x => x === ch).length]));
  const n = letters.length; const ic = n < 2 ? 0 : Object.values(counts).reduce((sum, c) => sum + c * (c - 1), 0) / (n * (n - 1));
  const caesarPreviews = Array.from({ length: 26 }, (_, shift) => ({ shift, preview: caesar(ciphertext, -shift).slice(0, 80) }));
  return { length: ciphertext.length, letters: n, indexOfCoincidence: Number(ic.toFixed(4)), topLetters: Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 5), candidates: [{ algorithm: ic > 0.055 ? 'Caesar / monoalphabetic' : 'Vigenere / polyalphabetic', confidence: ic > 0.055 ? 0.72 : 0.61 }], caesarPreviews };
}

function runSecurityTests() {
  const cases = [];
  const check = (id, name, fn) => { try { fn(); cases.push({ id, name, passed: true, detail: 'Passed' }); } catch (error) { cases.push({ id, name, passed: false, detail: error.message }); } };
  check('SEC-01', 'AES wrong key rejected', () => { const payload = aesGcmEncrypt('secret', 'right'); try { aesGcmDecrypt(payload, 'wrong'); throw new Error('wrong key was accepted'); } catch (e) { if (!/unable|auth|bad decrypt|authenticate/i.test(e.message)) throw e; } });
  check('SEC-02', 'AES tampering rejected', () => { const payload = aesGcmEncrypt('secret', 'right').split('.'); payload[5] = payload[5].slice(0, -1) + (payload[5].endsWith('A') ? 'B' : 'A'); try { aesGcmDecrypt(payload.join('.'), 'right'); throw new Error('tampered payload was accepted'); } catch (e) { if (!/unable|auth|authenticate|payload/i.test(e.message)) throw e; } });
  check('SEC-03', 'Vigenere empty key rejected', () => { try { classic('hello', 'Vigenere', '', false); throw new Error('empty key was accepted'); } catch (e) { if (!/key/i.test(e.message)) throw e; } });
  check('SEC-04', 'SHA digest changes with message', () => { if (digest('a', 'sha256') === digest('b', 'sha256')) throw new Error('digest collision in test'); });
  check('SEC-05', 'Classic round trips', () => { for (const [algorithm, key] of [['Caesar', 7], ['Vigenere', 'KEY'], ['Affine', '5,8'], ['Rail Fence', 3], ['Atbash', 'ignored']]) { const c = classic('Hello World', algorithm, key, false); if (classic(c, algorithm, key, true) !== 'Hello World') throw new Error(`${algorithm} round trip failed`); } });
  return cases;
}

async function route(req, res) {
  if (req.method === 'OPTIONS') return json(res, 204, {});
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  try {
    if (req.method === 'GET' && url.pathname === '/api/v1/health') return json(res, 200, { ok: true, service: 'WEGHA backend', timestamp: new Date().toISOString() });
    if (req.method === 'GET' && url.pathname === '/api/v1/algorithms') return json(res, 200, { ok: true, algorithms });
    if (req.method === 'GET' && url.pathname === '/api/v1/history') return json(res, 200, { ok: true, items: readHistory().reverse() });
    if (req.method === 'POST' && url.pathname === '/api/v1/crypto') {
      const body = await parseBody(req); const algorithm = required(body.algorithm, 'algorithm'); const mode = body.mode === 'decrypt' ? 'decrypt' : 'encrypt'; const input = required(body.message, 'message');
      const item = algorithms.find(x => x.id === algorithm); if (!item || item.kind !== 'cipher') throw new Error('Unknown encryption algorithm');
      const result = item.family === 'classic' ? classic(input, algorithm, body.key, mode === 'decrypt') : modern(input, algorithm, body.key, mode === 'decrypt');
      const response = { ok: true, mode, algorithm, plaintext: mode === 'encrypt' ? input : result, ciphertext: mode === 'encrypt' ? result : input, result, family: item.family };
      audit({ operation: mode === 'encrypt' ? 'encrypt' : 'decrypt', algorithm, family: item.family, status: 'success' }); return json(res, 200, response);
    }
    if (req.method === 'POST' && url.pathname === '/api/v1/hash') {
      const body = await parseBody(req); const input = required(body.text, 'text'); const algorithm = body.algorithm || 'sha256'; const allowed = ['sha256', 'sha512', 'HMAC-SHA256'];
      if (!allowed.includes(algorithm)) throw new Error('Unsupported hash algorithm'); const value = digest(input, algorithm, body.key); audit({ operation: 'hash', algorithm, status: 'success' }); return json(res, 200, { ok: true, algorithm, text: input, digest: value });
    }
    if (req.method === 'POST' && url.pathname === '/api/v1/analyze') { const body = await parseBody(req); const input = required(body.ciphertext, 'ciphertext'); return json(res, 200, { ok: true, analysis: analyzeCipher(input) }); }
    if (req.method === 'POST' && url.pathname === '/api/v1/tests/run') { const cases = runSecurityTests(); return json(res, 200, { ok: cases.every(x => x.passed), cases }); }
    if (req.method === 'POST' && url.pathname === '/api/v1/keys/generate') {
      const pair = crypto.generateKeyPairSync('rsa', { modulusLength: 2048, publicKeyEncoding: { type: 'spki', format: 'pem' }, privateKeyEncoding: { type: 'pkcs8', format: 'pem' } });
      return json(res, 200, { ok: true, type: 'rsa', publicKey: pair.publicKey, privateKey: pair.privateKey, warning: 'Keep the private key secret. It is never written to the history file.' });
    }
    if (req.method === 'GET') {
      const requested = url.pathname === '/' || url.pathname === '/login.html' ? 'login.html'
        : url.pathname === '/index.html' || url.pathname === '/app' ? 'index.html'
        : url.pathname === '/WEGHA_UI_Prototype.html' ? null
        : url.pathname.replace(/^\//, '');
      const file = requested === null ? INDEX_FILE : path.resolve(APP_ROOT, requested);
      const insideApp = file === INDEX_FILE || file === path.resolve(APP_ROOT, requested || '');
      if (insideApp && fs.existsSync(file) && fs.statSync(file).isFile() && (file === INDEX_FILE || file.startsWith(APP_ROOT + path.sep))) {
        const ext = path.extname(file).toLowerCase();
        const types = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg' };
        res.writeHead(200, { 'Content-Type': types[ext] || 'application/octet-stream', 'Cache-Control': 'no-store' }); return res.end(fs.readFileSync(file));
      }
    }
    return fail(res, 404, 'Not found');
  } catch (error) { return fail(res, 400, error.message || 'Request failed'); }
}

http.createServer(route).listen(PORT, '127.0.0.1', () => console.log(`WEGHA backend running at http://localhost:${PORT}`));
