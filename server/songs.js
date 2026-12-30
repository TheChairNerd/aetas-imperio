// Songs that whoever runs the place plays to a match: each lies in a private bucket for a day. Nobody can read or write there without an address
// that has been signed for exactly that, and that is only good for a while.
import crypto from 'node:crypto';
const hash = (s) => crypto.createHash('sha256').update(s).digest('hex'), mac = (k, s) => crypto.createHmac('sha256', k).update(s).digest(), enc = (s) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase());
/** A signed address (AWS Signature Version 4, in the query). headers: what the request has to say exactly like this, besides the host. */
export function sign({ method, host, path, region, id, secret, token = '', secs, at = new Date(), headers = {} }) {
  const time = at.toISOString().replace(/[-:]|\.\d+/g, ''), day = time.slice(0, 8), scope = `${day}/${region}/s3/aws4_request`, head = Object.entries({ host, ...headers }).map(([k, v]) => [k.toLowerCase(), String(v).trim()]).sort((a, b) => (a[0] < b[0] ? -1 : 1)), names = head.map(([k]) => k).join(';');
  const query = Object.entries({ 'X-Amz-Algorithm': 'AWS4-HMAC-SHA256', 'X-Amz-Credential': `${id}/${scope}`, 'X-Amz-Date': time, 'X-Amz-Expires': secs, ...(token ? { 'X-Amz-Security-Token': token } : {}), 'X-Amz-SignedHeaders': names }).map(([k, v]) => `${enc(k)}=${enc(String(v))}`).sort().join('&');
  const text = ['AWS4-HMAC-SHA256', time, scope, hash([method, path, query, ...head.map(([k, v]) => `${k}:${v}`), '', names, 'UNSIGNED-PAYLOAD'].join('\n'))].join('\n'), key = [region, 's3', 'aws4_request'].reduce(mac, mac('AWS4' + secret, day)); return `https://${host}${path}?${query}&X-Amz-Signature=${crypto.createHmac('sha256', key).update(text).digest('hex')}`;
}
/** put(song, type, size), get(song): addresses in the bucket, with the rights of the Lambda that runs this. */
export function bucketOf({ bucket, region, env = process.env }) {
  const q = (more) => sign({ host: `${bucket}.s3.${region}.amazonaws.com`, region, id: env.AWS_ACCESS_KEY_ID, secret: env.AWS_SECRET_ACCESS_KEY, token: env.AWS_SESSION_TOKEN || '', ...more });
  return { put: async (song, type, size) => q({ method: 'PUT', path: `/songs/${song}`, secs: 600, headers: { 'content-type': type, 'content-length': size } }), get: async (song) => q({ method: 'GET', path: `/songs/${song}`, secs: 1800 }) };
}
/** The same on one computer, in memory: answer(req, res) is true when the request was about a song. */
export function drawer(base) {
  const all = new Map(); return { put: async (song, type, size) => { all.set(song, { type, size, data: null }); if (all.size > 8) all.delete(all.keys().next().value); return `${base}/songs/${song}`; }, get: async (song) => `${base}/songs/${song}`,
    answer(req, res) {
      const s = all.get(/^\/songs\/([a-z0-9]{20})$/.exec(req.url || '')?.[1]), head = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, PUT', 'access-control-allow-headers': 'content-type' }; if (!s) return false; if (req.method === 'OPTIONS') { res.writeHead(204, head); res.end(); return true; }
      if (req.method === 'PUT' && !s.data) { const parts = []; let n = 0; req.on('data', (c) => { n += c.length; if (n <= s.size) parts.push(c); }); req.on('end', () => { const ok = n === s.size; if (ok) s.data = Buffer.concat(parts); res.writeHead(ok ? 200 : 400, head); res.end(); }); return true; }
      if (req.method !== 'GET' || !s.data) { res.writeHead(403, head); res.end(); return true; } const part = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || ''), from = part ? +part[1] : 0, to = part?.[2] ? Math.min(+part[2], s.data.length - 1) : s.data.length - 1; if (from > to) { res.writeHead(416, head); res.end(); return true; }
      res.writeHead(part ? 206 : 200, { ...head, 'content-type': s.type, 'accept-ranges': 'bytes', ...(part ? { 'content-range': `bytes ${from}-${to}/${s.data.length}` } : {}), 'content-length': to - from + 1 }); res.end(s.data.subarray(from, to + 1)); return true;
    } };
}
