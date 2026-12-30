// The game types on this device: the examples that come with the game, and what this player has made or been given. The workshop and the game look at the same shelf.
import { read } from '../sim/own.js';
import boom from '../../rules/types/boom-and-bust.json'; import hills from '../../rules/types/three-hills.json'; import night from '../../rules/types/long-night.json'; import heads from '../../rules/types/headhunters.json';
import rush from '../../rules/types/gold-rush.json'; import company from '../../rules/types/last-company.json'; import paper from '../../rules/types/paper-money.json';

/** The first of them is the game type that other games in the list are often made from: it stands at the head of every list. */
export const EXAMPLES = [boom, hills, night, heads, rush, company, paper], ROOM = 60;
const KEY = 'aetas-types', store = typeof localStorage === 'undefined' ? null : localStorage;
/** What this text looks like after the check: when a word of the type changes, the check has to be done again. */
export const seal = (doc) => { const s = JSON.stringify(doc); let a = 0x811c9dc5, b = 5381; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = (Math.imul(b, 33) + c) | 0; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
/** [{ doc, at, good, pub, from }], the last one touched first. good: the seal it had when it passed the check. pub: { id, seal }: it is in the public list, as it was then; from: it was taken from there. */
export function mine() { try { const l = JSON.parse(store?.getItem(KEY) || '[]'); return Array.isArray(l) ? l.filter((e) => e?.doc && typeof e.doc === 'object' && typeof e.doc.id === 'string') : []; } catch { return []; } }
const keep = (l) => { try { store?.setItem(KEY, JSON.stringify(l)); return true; } catch { return false; } };
export const find = (id) => mine().find((e) => e.doc.id === id) || null;
/** Puts a type on the shelf, in the place of the one with the same id. false: there is no room left on this device. */
export function put(doc, good = undefined) { const l = mine(), i = l.findIndex((e) => e.doc.id === doc.id), was = i >= 0 ? l.splice(i, 1)[0] : null; if (!was && l.length >= ROOM) return false; l.unshift({ doc, at: Date.now(), good: good === undefined ? (was?.good === seal(doc) ? was.good : '') : good, ...(was?.pub ? { pub: was.pub } : {}), ...(was?.from ? { from: was.from } : {}) }); return keep(l); }
/** Notes something about a type that is not part of it (pub, from); null: forget it. */
export function mark(id, more) { const l = mine(), e = l.find((q) => q.doc.id === id); if (!e) return false; for (const [k, v] of Object.entries(more)) if (v) e[k] = v; else delete e[k]; return keep(l); }
export const drop = (id) => keep(mine().filter((e) => e.doc.id !== id));
/** An id nobody on the shelf has yet. */
export function fresh(id) { const base = (String(id || 'my-type').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'my-type').slice(0, 26), used = new Set([...mine().map((e) => e.doc.id), ...EXAMPLES.map((d) => d.id)]); let n = base; for (let i = 2; used.has(n); i++) n = `${base}-${i}`; return n; }
/** Everything that can be played: [{ doc, own, good, from }]. What cannot be read yet stays in the workshop. */
export function playable() { const out = []; for (const e of mine()) { const { doc, faults } = read(e.doc); if (doc && !faults.some((f) => f.bad)) out.push({ doc, own: true, good: !!e.good && e.good === seal(e.doc), from: e.from || '' }); } for (const d of EXAMPLES) if (!out.some((o) => o.doc.id === d.id)) out.push({ doc: read(d).doc, own: false, good: true }); return out; }
