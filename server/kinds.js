// The public list of game types that players have made in the workshop (rules/). It lies in the same small table as the open tables, but it stays: each type has a row
// of its own, and one row holds the cards of all, so that looking for one asks for one thing only. There are no accounts: a type belongs to the device that published
// it, which shows this with its own secret word; only a print of that word is kept. What a type says is taken apart by read() in src/sim/own.js on every device that
// opens it, like a type out of a link; here only the shape is looked at, and what the card shows is taken from the type itself.
//   kinds { n, do, key, … }       kinds { n, … }, or kinds { n, err }     err: big · odd · same · many · full · wait · gone · busy
//   list { q, sort, from }        { list: [{ id, name, note, by, icon, colour, at, held, mine }], all }
//   get { id } · take { id }      { card, pack } · whoever takes one to play it is counted, once
//   put { pack, id? } · drop { id } · bad { id }     { id } · {} · {}     show it to everybody, or bring it up to date · take it out · tell that it does not belong here
import crypto from 'node:crypto'; import zlib from 'node:zlib';
const HOUR = 3600e3, MOST = 400, ROOM = 330000 /* bytes of the row with all cards: it may hold 400 KB */, EACH = 20 /* per device */, NEW = 40 /* per hour, from everybody together */, PAGE = 24, PACK = 30000 /* letters: a frame on AWS holds 32 KB */, LETTERS = 60000, DOUBT = 3 /* so many devices have to object before it is hidden until somebody has looked */, HANDS = 3000;
export const KIND = /^[B-DF-HJ-NP-TV-XZ]{8}$/; const KEY = (k) => typeof k === 'string' && k.length >= 8 && k.length <= 80; export const print = (s, n) => crypto.createHash('sha256').update(s).digest('hex').slice(0, n);
export const text = (s, n) => (typeof s === 'string' ? s : '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2060-\u2069<>]/g, '').trim().slice(0, n), both = (v, n) => { if (v && typeof v === 'object') { const en = text(v.en, n), es = text(v.es, n); return en && es ? { en, es } : en || es; } return text(v, n); };
const fold = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), words = (c) => fold([c.name, c.note].map((v) => (typeof v === 'object' ? v.en + ' ' + v.es : v)).join(' ') + ' ' + c.by);
/** The type in this text (src/rules/pack.js), or null. A small text could unpack into a huge one: that is stopped on the way. */
export function open(pack) { try { if (!/^[zj][\w-]+$/.test(pack)) return null; let b = Buffer.from(pack.slice(1), 'base64url'); if (pack[0] === 'z') b = zlib.inflateRawSync(b, { maxOutputLength: LETTERS * 3 }); const t = b.toString('utf8'), doc = t.length <= LETTERS ? JSON.parse(t) : null; return doc && typeof doc === 'object' && !Array.isArray(doc) && doc.v === 1 && both(doc.name, 40) ? doc : null; } catch { return null; } }
const cardOf = (doc) => ({ name: both(doc.name, 40), note: both(doc.note, 200), by: text(doc.by, 30), icon: /^\w{1,20}$/.test(doc.icon) ? doc.icon : '', colour: /^#[0-9a-f]{6}$/i.test(doc.colour) ? doc.colour : '' });

export function createKinds({ kv, now, newCode }) {
  let seen = null; const row = (id) => kv.get('K', id), shown = (c) => !c.off && !(c.bad >= DOUBT && !c.fine);
  async function all() { if (!seen || now() - seen.at > 2000) seen = { at: now(), list: (await kv.get('K', 'list'))?.data.list || [] }; return seen.list; }
  /** Changes the row with all cards, only if nobody else wrote in between. fn(data) answers with an error to leave it as it is. */
  async function shelf(fn) { for (let i = 0; i < 12; i++) { const it = await kv.get('K', 'list'), d = it?.data || { list: [], fresh: [] }, err = fn(d); if (err) return err === true ? '' : err; if (await kv.put('K', 'list', { v: (it?.v || 0) + 1, data: d }, it ? it.v : 0)) { seen = null; return ''; } } return 'busy'; }
  /** The same with the row of one type. */
  async function change(id, fn) { for (let i = 0; i < 12; i++) { const it = await row(id); if (!it) return null; if (fn(it.data) === false) return it.data; if (await kv.put('K', id, { v: it.v + 1, data: it.data }, it.v)) return it.data; } throw new Error('too busy'); }
  const card = ({ who, same, bad, fine, off, ...c }, me) => ({ ...c, ...(who === me ? { mine: true, ...(shown({ bad, fine, off }) ? {} : { hidden: true }) } : {}) });
  async function put(m, me) {
    if (typeof m.pack !== 'string' || m.pack.length > PACK) return { err: 'big' }; const doc = open(m.pack); if (!doc) return { err: 'odd' }; const t = now(), same = print(JSON.stringify({ ...doc, id: '' }), 16), c = cardOf(doc), old = KIND.test(m.id || '') ? await row(m.id) : null;
    const id = old?.data.who === me ? m.id : newCode(8), is = old?.data.who === me; if (is && t - old.data.at < 4000) return { err: 'wait' }; if (!is && await row(id)) return { err: 'busy' };
    const fits = (d) => { d.fresh = (d.fresh || []).filter((x) => t - x < HOUR); const twin = d.list.find((x) => x.same === same && x.id !== id); if (twin) return 'same'; if (d.list.some((x) => x.id === id)) return ''; if (d.list.filter((x) => x.who === me).length >= EACH) return 'many'; if (d.fresh.length >= NEW) return 'wait'; return d.list.length >= MOST ? 'full' : ''; };
    { const no = fits((await kv.get('K', 'list'))?.data || { list: [] }); if (no) return { err: no }; } if (is) await change(id, (d) => { d.pack = m.pack; d.at = t; }); else if (!(await kv.put('K', id, { v: 1, data: { who: me, pack: m.pack, at: t, made: t, held: [], bad: [] } }, 0))) return { err: 'busy' };
    const err = await shelf((d) => { const no = fits(d); if (no) return no; const was = d.list.find((x) => x.id === id); d.list = [...d.list.filter((x) => x.id !== id), { ...c, id, at: t, held: was?.held || 0, who: me, same, ...(was?.bad ? { bad: was.bad } : {}), ...(was?.fine ? { fine: true } : {}), ...(was?.off ? { off: true } : {}) }]; if (!was) d.fresh.push(t); return Buffer.byteLength(JSON.stringify(d.list)) > ROOM ? 'full' : ''; });
    if (err && !is) await kv.del('K', id); return err ? { err } : { id };
  }
  const away = async (id) => { await shelf((d) => { const n = d.list.length; d.list = d.list.filter((x) => x.id !== id); return d.list.length === n; }); await kv.del('K', id); };
  return {
    async hear(m) {
      if (!KEY(m.key)) return { err: 'odd' }; const me = print('kinds:' + m.key, 20), { do: what } = m;
      if (what === 'list') {
        const q = fold(text(m.q, 60)).split(/\s+/).filter(Boolean), from = Number.isInteger(m.from) && m.from > 0 ? m.from : 0, l = (await all()).filter((c) => (shown(c) || c.who === me) && (!m.mine || c.who === me)).filter((c) => { if (!q.length) return true; const w = words(c); return q.every((x) => w.includes(x)); }).sort((a, b) => (m.sort === 'most' ? b.held - a.held : 0) || b.at - a.at); return { list: l.slice(from, from + PAGE).map((c) => card(c, me)), all: l.length, from };
      }
      if (what === 'put') return put(m, me); if (!KIND.test(m.id || '')) return { err: 'gone' }; let c = (await all()).find((x) => x.id === m.id); if (!c) { seen = null; c = (await all()).find((x) => x.id === m.id); /* it may only just have come, through another copy of this program */ } const it = c && await row(m.id); if (!it || (!shown(c) && c.who !== me)) return { err: 'gone' };
      if (what === 'get') return { card: card(c, me), pack: it.data.pack };
      if (what === 'drop') { if (it.data.who !== me) return { err: 'gone' }; await away(m.id); return { id: m.id }; }
      if ((what === 'take' || what === 'bad') && it.data.who !== me) { const k = what === 'take' ? 'held' : 'bad', hand = me.slice(0, 10), d = await change(m.id, (q) => { if (q[k].includes(hand) || q[k].length >= HANDS) return false; q[k].push(hand); }); if (d) await shelf((s) => { const x = s.list.find((y) => y.id === m.id); if (!x || (x[k] || 0) >= d[k].length) return true; x[k] = d[k].length; }); }
      return { id: m.id };
    },
    /** For whoever runs the place: all of them, also the hidden ones; act: hide · show (it is fine, whatever people say) · away. */
    async rule({ id, act }) {
      if (KIND.test(id || '')) { if (act === 'away') await away(id); else if (act === 'hide' || act === 'show') await shelf((d) => { const x = d.list.find((y) => y.id === id); if (!x) return true; if (act === 'hide') x.off = true; else { delete x.off; x.fine = true; } }); }
      return (await all()).map(({ who, same, fine, ...c }) => ({ ...c, from: who.slice(0, 6), hidden: !shown({ ...c, fine }), fine: !!fine })).sort((a, b) => (b.bad || 0) - (a.bad || 0) || b.at - a.at).slice(0, 200); // one answer holds 128 KB; those that somebody objects to come first
    },
  };
}
