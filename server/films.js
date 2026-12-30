// The recordings of matches that were played on the internet. When one is over, one of the devices that played it brings its recording here (src/net/tape.js), and for
// five days everybody can watch it. Then it goes by itself, unless whoever runs the place has given it a star: those stay. The recordings lie in a private bucket and
// come and go by signed addresses that are good for a while; here is only the list. What is in a file is looked at closely by every device that opens it.
//   films { n, do, key, … }              films { n, … }, or films { n, err }     err: odd · big · wait · gone · busy · none
//   list { from, star }                  { list: [{ id, at, left, star?, … }], all }       left: how long it still stays
//   offer { match, size, card }          { id, put } an address for the file · { have } it is here already, or somebody is bringing it: true, 'soon'
//   done { match }                       { id }                                  the file is there
//   get { id }                           { url, card }
import { sign } from './songs.js'; import { text, both, print } from './kinds.js';
const HOUR = 3600e3, DAY = 24 * HOUR, STAY = 5 * DAY /* the bucket forgets them after as many days: server/aws/template.yaml */, LARGE = 8e6, MOST = 300 /* besides those with a star */, ROOM = 330000 /* bytes of the row with the list: it may hold 400 KB */, PAGE = 20, DESK = 50, EACH = 12 /* per device and hour */, NEW = 90 /* per hour, from everybody together */, COMING = 4 * 60e3, GOOD = 1800 /* seconds that an address to watch one is good for */;
export const FILM = /^[B-DF-HJ-NP-TV-XZ]{8}$/; const MATCH = /^[a-z0-9]{6,20}$/, KEY = (k) => typeof k === 'string' && k.length >= 8 && k.length <= 80, word = (s) => (typeof s === 'string' && /^[\w-]{1,48}$/.test(s) ? s : ''), whole = (v, most, d = 0) => (Number.isInteger(v) && v >= 0 && v <= most ? v : d);
const cardOf = (c) => (c && Array.isArray(c.seats) && c.seats.length && word(c.rules) ? { rules: word(c.rules), map: word(c.map), mode: word(c.mode), size: word(c.size), land: !!c.land, ...(c.own ? { own: both(c.own, 40) || '?' } : {}), secs: whole(c.secs, 1e6), won: whole(c.won, 15, -1), seats: c.seats.slice(0, 16).map((s) => ({ name: text(s?.name, 18), realm: word(s?.realm), team: whole(s?.team, 15), ...(s?.ai ? { ai: true } : {}) })) } : null);

/** bins: where the files lie. put(id, size), get(id, star): addresses · size(id): how large the one is that has come, or -1 · copy(id, star): to those that stay, or back · drop(id, star). */
export function createFilms({ kv, now, newCode, bins }) {
  let seen = null; const live = (c) => c.star || c.until > now(), shown = ({ match, who, until, ...c }) => ({ ...c, left: c.star ? 0 : Math.max(0, until - now()) });
  async function all(fresh = false) { if (fresh || !seen || now() - seen.at > 2000) seen = { at: now(), list: (await kv.get('F', 'list'))?.data.list || [] }; return seen.list.filter(live); }
  /** Changes the list, only if nobody else wrote in between. fn(data) answers with an error to leave it as it is. */
  async function shelf(fn) { for (let i = 0; i < 12; i++) { const it = await kv.get('F', 'list'), d = it?.data || { list: [], fresh: [] }; d.list = d.list.filter(live); d.fresh = (d.fresh || []).filter(([t]) => now() - t < HOUR); const err = fn(d); if (err) return err; if (await kv.put('F', 'list', { v: (it?.v || 0) + 1, data: d }, it ? it.v : 0)) { seen = null; return ''; } } return 'busy'; }
  async function offer(m, me) {
    const card = cardOf(m.card); if (!MATCH.test(m.match || '') || !card) return { err: 'odd' }; if (!Number.isInteger(m.size) || m.size < 100 || m.size > LARGE) return { err: 'big' }; if ((await all(true)).some((c) => c.match === m.match)) return { have: true };
    const t = now(), was = await kv.get('F', m.match); if (was?.data.gone && t - was.data.at < STAY) return { have: true }; if (was && t - was.data.at < COMING && was.data.who !== me) return { have: 'soon' }; const err = await shelf((d) => { if (d.fresh.length >= NEW || d.fresh.filter(([, w]) => w === me).length >= EACH) return 'wait'; d.fresh.push([t, me]); }); if (err) return { err };
    const id = newCode(8); if (!(await kv.put('F', m.match, { v: (was?.v || 0) + 1, data: { id, who: me, at: t, size: m.size, card }, ttl: Math.floor((t + HOUR) / 1000) }, was ? was.v : 0))) return { have: 'soon' }; return { id, put: await bins.put(id, m.size) };
  }
  async function done(m, me) {
    const it = MATCH.test(m.match || '') ? await kv.get('F', m.match) : null, q = it?.data; if (!q || q.gone || q.who !== me || now() - q.at > HOUR) return { err: 'gone' }; if ((await bins.size(q.id)) !== q.size) return { err: 'gone' }; const t = now();
    const err = await shelf((d) => { if (d.list.some((c) => c.match === m.match)) return; d.list.push({ ...q.card, id: q.id, match: m.match, who: me, at: t, until: t + STAY, bytes: q.size }); /* when there is no room, the oldest goes a little sooner */ const spare = d.list.filter((c) => !c.star).sort((a, b) => a.at - b.at); while (spare.length > 1 && (spare.length > MOST || Buffer.byteLength(JSON.stringify(d.list)) > ROOM)) { const c = spare.shift(); d.list = d.list.filter((x) => x !== c); } });
    if (err) return { err }; await kv.del('F', m.match); return { id: q.id };
  }
  const page = (l, from, n) => { const a = whole(from, 1e6); return { list: l.sort((p, q) => q.at - p.at).slice(a, a + n).map(shown), all: l.length, from: a }; };
  return {
    async hear(m) {
      if (!KEY(m.key)) return { err: 'odd' }; const me = print('films:' + m.key, 12); if (m.do === 'list') return page((await all()).filter((c) => !m.star || c.star), m.from, PAGE); if (m.do === 'offer') return offer(m, me); if (m.do === 'done') return done(m, me); if (m.do !== 'get') return { err: 'odd' };
      const find = (l) => l.find((x) => x.id === m.id), c = FILM.test(m.id || '') ? find(await all()) || find(await all(true)) : null; return c ? { url: await bins.get(c.id, !!c.star), card: shown(c) } : { err: 'gone' };
    },
    /** For whoever runs the place: act: star (it stays for good) · plain (its days run again: at least one is left) · away. */
    async rule({ id, act, from, star }) {
      if (act) {
        const c = FILM.test(id || '') ? (await all(true)).find((x) => x.id === id) : null; if (!c) return { err: 'Esa grabación ya no está.' }; let err = ''; const mark = (f) => shelf((d) => { const x = d.list.find((y) => y.id === id); if (x) f(x, d); });
        /* the file is in its new place before the list says so, and only then goes from the old one */ if (act === 'star' && !c.star) { await bins.copy(id, true); err = await mark((x) => { x.star = true; }); if (!err) await bins.drop(id, false); }
        else if (act === 'plain' && c.star) { await bins.copy(id, false); err = await mark((x) => { delete x.star; x.until = Math.max(x.at + STAY, now() + DAY); }); if (!err) await bins.drop(id, true); } else if (act === 'away') { /* the other devices that played it would bring it again */ const was = await kv.get('F', c.match); await kv.put('F', c.match, { v: (was?.v || 0) + 1, data: { gone: true, at: now() }, ttl: Math.floor((now() + STAY) / 1000) }); err = await mark((x, d) => { d.list = d.list.filter((y) => y !== x); }); if (!err) await bins.drop(id, !!c.star); } if (err) return { err: 'Hay mucho movimiento en este momento. Prueba otra vez.' };
      }
      const l = await all(true); return { ok: true, now: now(), days: STAY / DAY, stars: l.filter((c) => c.star).length, films: page(l.filter((c) => !star || c.star), from, DESK) };
    },
  };
}

/** The bucket, with the rights of the Lambda that runs this. Those under reels/ go after five days, those under kept/ stay. */
export function filmsOf({ bucket, region, env = process.env, ask = fetch }) {
  const at = (id, star) => `/${star ? 'kept' : 'reels'}/${id}`, q = (method, path, more = {}) => sign({ method, path, host: `${bucket}.s3.${region}.amazonaws.com`, region, id: env.AWS_ACCESS_KEY_ID, secret: env.AWS_SECRET_ACCESS_KEY, token: env.AWS_SESSION_TOKEN || '', secs: 600, ...more }), go = (method, path, headers = {}) => ask(q(method, path, { secs: 60, headers }), { method, headers, signal: AbortSignal.timeout(9000) });
  return {
    put: async (id, size) => q('PUT', at(id), { headers: { 'content-type': 'application/octet-stream', 'content-length': size } }), get: async (id, star) => q('GET', at(id, star), { secs: GOOD }),
    async size(id) { const r = await go('HEAD', at(id)); return r.ok ? +r.headers.get('content-length') : -1; },
    async copy(id, star) { const r = await go('PUT', at(id, star), { 'x-amz-copy-source': `/${bucket}${at(id, !star)}` }), t = await r.text(); /* it may say 200 and fail all the same */ if (!r.ok || !t.includes('<ETag>')) throw new Error(`the recording could not be copied: ${r.status}`); },
    async drop(id, star) { const r = await go('DELETE', at(id, star)); if (!r.ok) console.error('a recording was not deleted', r.status); },
  };
}
/** The same on one computer, in memory: answer(req, res) is true when the request was about a recording. */
export function filmDrawer(base) {
  const all = new Map(), at = (id, star) => (star ? 'kept/' : 'reels/') + id, head = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, PUT', 'access-control-allow-headers': 'content-type' };
  return {
    all, put: async (id, size) => { all.set(at(id), { size, data: null }); if (all.size > 60) all.delete([...all.keys()].find((k) => k.startsWith('reels/'))); return `${base}/${at(id)}`; }, get: async (id, star) => `${base}/${at(id, star)}`, size: async (id) => all.get(at(id))?.data?.length ?? -1, copy: async (id, star) => { const f = all.get(at(id, !star)); if (!f?.data) throw new Error('not there'); all.set(at(id, star), f); }, drop: async (id, star) => { all.delete(at(id, star)); },
    answer(req, res) {
      const f = all.get(/^\/((?:reels|kept)\/[B-Z]{8})$/.exec(req.url || '')?.[1]), end = (n, d) => { res.writeHead(n, d ? { ...head, 'content-type': 'application/octet-stream', 'content-length': d.length } : head); res.end(d); }; if (!f) return false; if (req.method === 'OPTIONS') { end(204); return true; }
      if (req.method === 'PUT' && !f.data) { const parts = []; let n = 0; req.on('data', (c) => { n += c.length; if (n <= f.size) parts.push(c); }); req.on('end', () => { const ok = n === f.size; if (ok) f.data = Buffer.concat(parts); end(ok ? 200 : 400); }); return true; } if (req.method === 'GET' && f.data) end(200, f.data); else end(403); return true;
    },
  };
}
