// Where the recordings of matches lie on this device (IndexedDB): for every match a head for the list, and what was recorded, bit by bit while it is played, so that a page
// that is closed or crashes loses half a minute at most; in one piece when the match is over.
import { assemble } from './tape.js';
import { press, open as unpress } from './snap.js';
export const DAY = 86400e3, STAY = 5 * DAY; /* so long they stay by themselves; those with a star stay for good */
const NAME = 'aetas-tapes', KEEP = 200 /* besides those with a star, however new they are */, OLD = 3 * 86400e3 /* after that nobody goes on with a match */;
const done = (r) => new Promise((yes, no) => { r.onsuccess = () => yes(r.result); r.onerror = () => no(r.error); }), settled = (t) => new Promise((yes, no) => { t.oncomplete = () => yes(); t.onerror = t.onabort = () => no(t.error); });
let base = null; const open = () => (base ||= new Promise((yes, no) => { if (typeof indexedDB === 'undefined') { no(new Error('shelf')); return; } const r = indexedDB.open(NAME, 1); r.onupgradeneeded = () => { r.result.createObjectStore('heads', { keyPath: 'id' }); r.result.createObjectStore('bits', { keyPath: ['id', 'n'] }); }; r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); base = null; }; yes(r.result); }; r.onerror = () => no(r.error); r.onblocked = () => no(new Error('blocked')); }).catch((e) => { base = null; throw e; }));
const of = (id) => IDBKeyRange.bound([id, -1], [id, Infinity]);
async function write(f) { const t = (await open()).transaction(['heads', 'bits'], 'readwrite'), end = settled(t); f(t.objectStore('heads'), t.objectStore('bits')); await end; }

export const shelf = {
  /** The heads of all recordings, the newest first. */
  async heads() { const t = (await open()).transaction('heads'); return (await done(t.objectStore('heads').getAll())).sort((a, b) => b.at - a.at); },
  async head(id) { return (await done((await open()).transaction('heads').objectStore('heads').get(id))) || null; },
  async bits(id) { return done((await open()).transaction('bits').objectStore('bits').getAll(of(id))); },
  put: (head, bit = null) => write((h, b) => { h.put(head); if (bit) b.put({ id: head.id, ...bit }); }),
  /** All of it as one, instead of the bits. */
  whole: (head, tape) => write((h, b) => { b.delete(of(head.id)); b.put({ id: head.id, n: 0, w: 'whole', tape }); h.put(head); }),
  drop: (id) => write((h, b) => { h.delete(id); b.delete(of(id)); }),
};
/** A whole recording from the shelf, also of a match that never came to its end: what fromFile() of tape.js gives, or null. */
export async function take(id, from = shelf) {
  const h = await from.head(id), l = h ? await from.bits(id) : []; if (!l.length) return null; const { players, ...head } = h; if (l[0].w === 'whole') return { ...head, ...l[0].tape, log: await unpress(l[0].tape.log) }; const t = assemble(l, h.exact); return t.turns ? { ...head, ...t } : null;
}
/** Makes one piece of what was written bit by bit. */
export async function finish(head, to = shelf) {
  const t = assemble(await to.bits(head.id), head.exact); if (head.exact && t.spans.length === 1 && !t.spans[0][0]) t.roots = []; t.log = await press(t.log); const long = (l) => l.reduce((a, q) => a + (q.data ?? q[1]).length, 0);
  Object.assign(head, { turns: t.turns, done: true, size: t.log.length + long(t.roots) + long(Object.values(t.tracks).flat()) }); await to.whole(head, t);
}
/** Puts a recording there that came as a file. more: what else its head says; lent: its word among those of everybody (gallery.js), then it is only here to be watched. */
export async function lay(t, to = shelf, more = {}) { const { log, spans, turns, roots, sums, tracks, ...head } = t, id = head.id + '-' + Date.now().toString(36); const h = { ...head, id, exact: false, players: t.setup.players, turns, done: true, star: false, size: 0, came: Date.now(), ...more }; const tape = { log: await press(log), spans, turns, roots, sums, tracks }; h.size = JSON.stringify(tape).length; await to.whole(h, tape); return h; }
/** So long this one still stays, or Infinity. It counts from the last time that something was written, or from when it came as a file. */
export const left = (h, now = Date.now()) => (h.star ? Infinity : h.lent ? h.came + DAY - now : Math.max(h.last || 0, h.came || 0, h.at) + STAY - now);
/** Makes room: whatever is older than five days goes, unless it has a star. not: the one that is being written. */
export async function tidy(not = '', from = shelf, now = Date.now()) { let n = 0; for (const h of await from.heads()) { if (h.id === not) continue; if (left(h, now) <= 0 || (!h.star && ++n > KEEP - 1)) await from.drop(h.id); else if (!h.done && now - (h.last || h.at) > OLD) await finish(h, from); } }
