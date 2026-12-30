// Records a match while it is played or watched: every turn with its orders, and the track of the person at this device (tape.js). Every half minute it goes onto the shelf.
// At a table with others, everybody's device hands the referee the pieces of its own track. Nobody gets to see them while the match is on; when it is over, every device
// that recorded it asks for those of the others, and for turns it has missed.
import { pack, press } from './snap.js';
import { fingerprint } from '../sim/sim.js';
import { PIECE, PARTS, trackWriter, squeeze, assemble, missing } from './tape.js';
import { shelf as here, tidy, finish } from './shelf.js';

const RULES = typeof __RULES__ === 'string' ? __RULES__ : 'home', BUILD = typeof __BUILD__ === 'string' ? __BUILD__ : '', SHORT = 600 /* turns: a match of less than a minute is not worth keeping */, AFTER = 3200 /* so long the last turns still belong to it when it is over */;
/** A short name for a text: the same text, the same name. */
export const nameFor = (text) => { let a = 0x811c9dc5, b = 0x9e3779b9; for (let i = 0; i < text.length; i++) { const c = text.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b ^ c, 2246822519) ^ (b >>> 13); } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };

/**
 * setup, state: what the match was opened with. seat: whose track this is, or -1. match: what the referee calls it, when there is one. eye(): a sample of what the player does now (ui/trace.js).
 * share(piece): gives a piece of the track to the referee. ask(miss): asks it for everything else. more: what else the head of it says.
 * Answers with { turn(S, c), leapt(S), hear(m), again(), stop(), id, ready: a promise of the id when it can be watched, or of null }.
 */
export function createRecorder({ setup, state = null, seat = -1, match = '', eye = null, share = null, ask = null, more = {}, shelf = here, now = Date.now, wait = (f, ms) => setTimeout(f, ms) }) {
  const key = nameFor(match + JSON.stringify(setup)), sent = new Map(), exact = !!match; let id = `${key}-${now().toString(36)}`, n = 0, lines = [], sums = [], from = 0, next = -1, head = null, over = 0, shut = false, broken = false, seated = seat >= 0, sealed = false, asked = false, part = 0, heard = 0, ripe; const ready = new Promise((yes) => { ripe = yes; });
  /** Everything goes onto the shelf in the order in which it came. */
  let chain = Promise.resolve(); const later = (f) => (chain = chain.then(async () => { if (!broken) await f(); }).catch((e) => { if (!broken) console.warn('not recorded:', e?.message || e); broken = true; }));
  const put = (bit) => later(() => shelf.put(head, { n: n++, ...bit }));
  later(async () => {
    /* the same match again: the page was loaded anew, or it goes on after a while */ const was = state || match ? (await shelf.heads()).find((h) => h.key === key && !h.done) : null; if (was) { id = was.id; const old = await shelf.bits(id); n = (old.at(-1)?.n ?? -1) + 1; for (const b of old) if (b.w === 'track' && b.seat === seat) { sent.set(b.k, b.data); part = Math.max(part, b.k % PARTS + 1) % PARTS; } } else await tidy(id, shelf, now());
    head = was || { id, key, exact, at: now(), rules: RULES, build: BUILD, setup, seat, players: setup.players.map((p) => ({ name: p.name, realm: p.realm, team: p.team, ai: p.ai || null })), turns: 0, over: null, done: false, star: false, size: 0, ...more }; if (state) await root(since, first);
  });
  /** The match as it stands: from here on the recording goes on with it. */
  const root = async (tick, text) => { const data = await press(text); await shelf.put(head, { n: n++, w: 'root', tick, data }); head.size += data.length; }; const first = state ? pack(state) : '', since = state?.tick;
  const track = trackWriter((q, a) => { const job = squeeze(a); /* the others get it even when this device keeps nothing */ chain = chain.then(async () => { const k = q * PARTS + part, data = await job; sent.set(k, data); share?.({ k, d: data }); if (!broken) await shelf.put(head, { n: n++, w: 'track', seat, k, data }); }).catch((e) => { broken = true; console.warn('not recorded:', e?.message || e); }); });
  /** What has come together goes onto the shelf. */
  function flush() { if (!lines.length && next <= from) return; const text = `[${lines.join()}]`, a = from, b = next, h = sums; lines = []; sums = []; from = next; head && (head.turns = next); later(async () => { head.last = now(); head.turns = Math.max(b, 0); head.size += text.length >> 3; await shelf.put(head, { n: n++, w: 'log', from: a, to: b, text, sums: h }); }); }
  const own = () => { if (seated) track.flush(); };
  /** The match is over, or this player goes: the last pieces, then what the others have. */
  function close() {
    if (shut) return; shut = true; own(); flush(); if (next < SHORT) { sealed = true; later(() => shelf.drop(id)); chain.then(() => ripe(null)); return; } if (!over) { sealed = true; chain.then(() => ripe(broken ? null : id)); return; } /* perhaps it goes on another day */
    if (!ask) { wait(seal, 300); return; } wait(() => { asked = true; chain.then(async () => { if (!broken) ask(missing(assemble(await shelf.bits(id), exact).spans)); }).catch(() => {}); }, 1500); /* as long as something comes in, it waits for more: sixteen people on a slow line take a while */ const from = heard = now(), look = () => { const t = now(), left = Math.min(heard + 20000, from + 240000) - t; if (left <= 0) seal(); else if (!sealed) wait(look, left); }; wait(look, 20000);
  }
  async function seal() { if (sealed) return; sealed = true; later(() => finish(head, shelf)); await chain; ripe(broken ? null : id); }
  return {
    get id() { return id; }, ready, get key() { return key; },
    /** Just before a turn is played. */
    turn(S, c) {
      if (shut) return; const t = S.tick / 2; if (next < 0) from = next = t; if (t !== next) { flush(); from = t; } if (c.length) lines.push(JSON.stringify([t, c])); next = t + 1;
      if (t % PIECE === 0) { sums.push([S.tick, fingerprint(S)]); } if (seated && eye) { if (S.players[seat].alive && !S.over) { const s = eye(); if (s) track.put(t, s); } else { own(); seated = false; } } if (next - from >= PIECE) flush();
      if (S.over && !over) { over = t; later(() => { head.over = { team: S.over.team, how: S.over.how }; }); own(); seated = false; wait(close, AFTER); }
    },
    /** A picture has taken the match to another moment. */
    leapt(S) { if (shut) return; flush(); from = next = Math.ceil(S.tick / 2); const tick = S.tick; let text; try { text = pack(S); } catch { return; } later(() => root(tick, text)); },
    /** The page may be gone in a moment. */ hide() { if (!shut) { own(); flush(); } },
    /** What the referee sends when it is over: { seat, p: [[k, text]] }, { log, from, to }, or { end: true }. */
    hear(m) { if (sealed) return; heard = now(); if (m.end) { if (asked) wait(seal, 2500); /* somebody's last piece may still be on its way */ return; } if (Array.isArray(m.p)) for (const [k, data] of m.p) if (m.seat !== seat && typeof data === 'string' && Number.isInteger(k)) put({ w: 'track', seat: m.seat, k, data }); if (Array.isArray(m.log)) put({ w: 'fill', from: m.from, to: m.to, text: JSON.stringify(m.log) }); },
    /** Another device has become the referee: it knows nothing of what was handed over before. */
    again() { if (share && !over) for (const [k, d] of sent) share({ k, d }); },
    /** The player leaves the match. */
    stop: close,
  };
}
