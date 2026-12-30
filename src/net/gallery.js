// The recordings of everybody (server/films.js). A match that was played on the internet lies at the meeting place for five days, so that anybody can watch it, like the
// match itself while it was on; one to which whoever runs the place has given a star stays. When a match is over, one of the devices that played it brings its recording.
import { MEET } from './where.js';
import { asker } from './ask.js';
import { TPS } from '../sim/data.js';
import { shelf, take, lay } from './shelf.js';
import { toFile, fromFile } from './tape.js';

export const THERE = !!MEET; const LARGE = 8e6, SOON = 260e3;
const WHY = { busy: 'The recordings of everybody do not answer. Try again in a moment.', none: 'The recordings of everybody do not answer. Try again in a moment.', gone: 'This recording is not there any more.' }, usual = asker('films', WHY);

/** What the list says about a recording. h: its head, t: the recording. */
export const cardOf = (t) => ({ rules: t.rules, map: t.setup.map, mode: t.setup.mode, size: t.setup.size, land: !!t.setup.land, ...(t.setup.own ? { own: t.setup.own.name } : {}), secs: Math.round(t.turns * 2 / TPS), won: t.over?.team ?? -1, seats: t.setup.players.map((p) => ({ name: p.name, realm: p.realm, team: p.team, ai: !!p.ai })) });

/** { list: [{ id, at, left, star, rules, map, mode, size, own, secs, won, seats }], all }, the newest first. left: milliseconds until it goes. */
export const look = ({ star = false, from = 0 } = {}, ask = usual) => ask('list', { star, from });

/** Brings the recording of a match that is over, unless somebody else has. Nobody has to wait for it. Answers with its word there, or ''. */
export async function offer(id, { ask = usual, from = shelf, send = fetch, wait = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}) {
  const head = await from.head(id), t = head?.done && head.over && head.key ? await take(id, from) : null; if (!t || t.spans.length !== 1 || (t.spans[0][0] && !t.roots.length)) return '';      // only a whole one
  const { came, lent, last, ...rest } = t, file = await toFile({ ...rest, id: head.key, seat: -1 }); if (file.size > LARGE) return '';
  for (let i = 0; i < 2; i++) { const m = await ask('offer', { match: head.key, size: file.size, card: cardOf(t) }); if (m.have === 'soon' && !i) { /* somebody is bringing it: did they get there? */ await wait(SOON); continue; } if (!m.put) return ''; const r = await send(m.put, { method: 'PUT', headers: { 'content-type': 'application/octet-stream' }, body: file }); if (!r.ok) throw new Error('HTTP ' + r.status); return (await ask('done', { match: head.key })).id; } return '';
}

/** Gets one to watch it. It lies on the shelf of this device for a day, and is not in its list. Answers with the head it has there. */
export async function fetchFilm(id, { ask = usual, to = shelf, get = fetch } = {}) {
  const here = (await to.heads()).find((h) => h.lent === id); if (here) return here; const m = await ask('get', { id }), r = await get(m.url); if (!r.ok) throw Object.assign(new Error(WHY.gone), { why: 'gone' }); return lay(await fromFile(await r.blob()), to, { lent: id, at: m.card.at });
}
