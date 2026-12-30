// The public list of game types: what players everywhere have made and want to show. It lies at the meeting place (server/kinds.js), so there is none without it.
// Whoever publishes something is known there only by the secret word of their device. What comes from there is read by read() in src/sim/own.js like any other.
import { MEET } from '../net/where.js';
import { asker } from '../net/ask.js';
import { read } from '../sim/own.js';
import { pack, unpack } from './pack.js';
import { mine, put, fresh, playable, seal, mark, EXAMPLES } from './shelf.js';

export const THERE = !!MEET, WORD = /^[B-DF-HJ-NP-TV-XZ]{8}$/;
const WHY = { big: 'This game is too long for the public list.', odd: 'The public list could not read this game.', same: 'This very game is in the public list already.', many: 'You have twenty games in the public list. Take one out first.', full: 'The public list is full at the moment.', wait: 'Too many games are arriving at the moment. Try again a little later.', gone: 'This game is not in the public list any more.', busy: 'The public list does not answer. Try again in a moment.' };
const ask = asker('kinds', WHY);

/** { list: [{ id, name, note, by, icon, colour, at, held, mine, hidden }], all }. sort: 'new' or 'most'. */
export const look = ({ q = '', sort = 'most', from = 0 } = {}) => ask('list', { q, sort, from });
/** The type behind a card: { doc, card, bad }. bad: something in it cannot be read by this version of the game. */
export async function fetchKind(id) { const m = await ask('get', { id }), raw = await unpack(m.pack), r = raw && read(raw); if (!r?.doc) throw new Error(WHY.odd); return { doc: r.doc, card: m.card, bad: r.faults.some((f) => f.bad) }; }
/** Somebody takes it to play: that is counted once for each device. Nobody has to wait for it. */
export const taken = (id) => { if (THERE) ask('take', { id }).catch(() => {}); };
export const report = (id) => ask('bad', { id });
/** Shows a type to everybody, or brings it up to date there. */
export async function publish(doc) {
  const e = mine().find((q) => q.doc.id === doc.id), bare = (d) => seal({ ...read(d).doc, id: '' }); if (EXAMPLES.some((d) => bare(d) === bare(doc))) throw new Error('This is one of the examples: everybody has it already.');
  let m; const text = await pack(doc); try { m = await ask('put', { pack: text, id: e?.pub?.id }); } catch (x) { if (x.why === 'same' && e?.pub) return e.pub.id; throw x; } mark(doc.id, { pub: { id: m.id, seal: seal(doc) } }); return m.id;
}
/** id: its word in the list, for one whose maker has thrown their own away already. */
export async function withdraw(doc, id = '') { const e = mine().find((q) => q.doc.id === doc.id), k = id || e?.pub?.id; if (k) try { await ask('drop', { id: k }); } catch (x) { if (x.why !== 'gone') throw x; } mark(doc.id, { pub: null }); }
/** Puts a type from the list on the shelf of this device. Answers with it as it lies there, or null when there is no room. */
export function keepIt(doc, id) { const same = playable().find((e) => JSON.stringify({ ...e.doc, id: '' }) === JSON.stringify({ ...doc, id: '' })); taken(id); if (same) return same.doc; const d = { ...doc, id: fresh(doc.id) }; if (!put(d)) return null; mark(d.id, { from: id }); return d; }
