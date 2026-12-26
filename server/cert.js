// A certificate for this computer's own addresses, made on the spot. Browsers warn once about it because nobody else vouches for it;
// without one they do not hand out the microphone or WebGPU on a local network.
import { generateKeyPairSync, createSign, randomBytes, X509Certificate } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
const tlv = (tag, ...parts) => { const b = Buffer.concat(parts.map((p) => (Buffer.isBuffer(p) ? p : Buffer.from(p)))), n = b.length, len = n < 128 ? [n] : n < 256 ? [0x81, n] : [0x82, n >> 8, n & 255]; return Buffer.concat([Buffer.from([tag, ...len]), b]); }, seq = (...p) => tlv(0x30, ...p), oid = (...h) => tlv(0x06, h), yes = Buffer.from([0x01, 0x01, 0xff]);
const time = (d) => tlv(0x17, d.toISOString().replace(/[-:T]/g, '').slice(2, 14) + 'Z'), ECDSA = seq(oid(0x2a, 0x86, 0x48, 0xce, 0x3d, 0x04, 0x03, 0x02)), pem = (name, der) => `-----BEGIN ${name}-----\n${der.toString('base64').replace(/.{64}/g, '$&\n')}\n-----END ${name}-----\n`;
export function makeCert(names) {
  const { publicKey, privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' }), who = seq(tlv(0x31, seq(oid(0x55, 0x04, 0x03), tlv(0x0c, 'Aetas Imperio LAN')))), serial = randomBytes(12); serial[0] = (serial[0] & 0x7f) | 1; const from = new Date(Date.now() - 864e5), to = new Date(Date.now() + 390 * 864e5);
  const alt = seq(...names.map((n) => (/^\d+\.\d+\.\d+\.\d+$/.test(n) ? tlv(0x87, n.split('.').map(Number)) : tlv(0x82, n)))), ext = (id, critical, body) => seq(oid(0x55, 0x1d, id), ...(critical ? [yes] : []), tlv(0x04, body));
  const body = seq(tlv(0xa0, [0x02, 0x01, 0x02]), tlv(0x02, serial), ECDSA, who, seq(time(from), time(to)), who, publicKey.export({ type: 'spki', format: 'der' }), tlv(0xa3, seq(ext(0x11, false, alt), ext(0x13, true, seq(yes)), ext(0x0f, true, tlv(0x03, [0x02, 0x84])), ext(0x25, false, seq(oid(0x2b, 0x06, 0x01, 0x05, 0x05, 0x07, 0x03, 0x01))))));
  const sign = createSign('SHA256').update(body).sign(privateKey); return { cert: pem('CERTIFICATE', seq(body, ECDSA, tlv(0x03, [0], sign))), key: privateKey.export({ type: 'pkcs8', format: 'pem' }) };
}
/** Keeps the certificate in a file, so that a device that once said yes is not asked again. A new one is made when the addresses change. */
export function certFor(file, names) { try { const c = JSON.parse(readFileSync(file, 'utf8')), x = new X509Certificate(c.cert); if (names.every((n) => c.names.includes(n)) && Date.parse(x.validTo) > Date.now() + 7 * 864e5) return c; } catch { /* none yet */ } const c = { names, ...makeCert(names) }; try { mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, JSON.stringify(c)); } catch { /* read-only folder: a new one next time */ } return c; }
