// A picture of a whole match at one moment, small enough to send: whoever comes to watch late goes on from there, instead of
// playing everything again from the first day. It has to be exact to the last digit, or the copy goes its own way.
// Everything in the simulation is plain data except the ways (paths.js), which are only remembered, and the dice, which are one number.
// It is taken just before the turn that carries the order { k: 'look' }: with it every device forgets its ways at the same moment.
import { createSim } from '../sim/sim.js';
import { still } from '../sim/tale.js';
import { K } from '../sim/map.js';

/** What follows from the setup alone, and is never changed afterwards. */
const MEAT = K.MEAT, SAME = new Set(['paths', 'rng', 'rule', 'cal', 'height']), KINDS = { Uint8Array, Int32Array, Float32Array, Uint16Array, Int16Array, Uint32Array, Int8Array, Float64Array };
export const b64 = (u) => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); }, bytes = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));

/** Everything about the match S as text. Things that are used in several places stay one thing. */
export function pack(S) {
  let seen = new Map();
  /** What a player's units can do is remembered, and whether it was remembered already makes a difference when something new is learned: it goes along as it is, by itself. */
  const apart = (v) => { const was = seen; seen = null; const p = put(v); seen = was; return { $p: p }; };
  function put(v) {
    if (typeof v === 'number') return Number.isFinite(v) && !Object.is(v, -0) ? v : { $n: Object.is(v, -0) ? '-0' : String(v) }; if (v === undefined) return { $u: 1 }; if (v === null || typeof v !== 'object') { if (typeof v === 'function' || typeof v === 'symbol') throw new Error('cannot be packed'); return v; }
    if (seen) { if (seen.has(v)) return { $r: seen.get(v) }; seen.set(v, seen.size); } if (ArrayBuffer.isView(v)) return { $t: v.constructor.name, d: b64(new Uint8Array(v.buffer, v.byteOffset, v.byteLength)) };
    if (v instanceof Map) return { $m: Array.from(v, ([k, x]) => [put(k), put(x)]) }; if (v instanceof Set) return { $s: Array.from(v, put) };
    if (Array.isArray(v)) { const a = Array.from(v, put), more = Object.keys(v).filter((k) => !/^\d+$/.test(k)); return more.length ? { $a: a, x: more.map((k) => [k, put(v[k])]) } : a; }
    const o = {}; for (const k of Object.keys(v)) o[k] = k === 'stats' ? apart(v[k]) : put(v[k]); return o;
  }
  return JSON.stringify({ dice: S.rng.state, all: Object.keys(S).filter((k) => !SAME.has(k)).map((k) => [k, put(S[k])]) });
}
/** Fills what an older version did not know yet with what this one begins with. */
const learn = (v, fresh) => { for (const k of Object.keys(fresh)) if (!(k in v)) v[k] = fresh[k]; return v; };
/** The match again, ready to go on. setup: what createSim takes. old: it was written by another version of the game, so whatever is missing gets its first value. Only for matches that are played alone. */
export function unpack(text, setup, old = false) {
  const j = JSON.parse(text), S = createSim(setup), first = old ? { players: S.players, house: S.ents.find((e) => !e.unit), unit: S.ents.find((e) => e.unit) } : null; let seen = [];
  function get(v) {
    if (v === null || typeof v !== 'object') return v; if ('$n' in v) return Number(v.$n); if ('$u' in v) return undefined; if ('$r' in v) return seen[v.$r]; if ('$p' in v) { const was = seen; seen = []; const p = get(v.$p); seen = was; return p; } const n = seen.length; seen.push(null);
    if ('$t' in v) { const b = bytes(v.d); return (seen[n] = new KINDS[v.$t](b.buffer)); } if ('$m' in v) { const m = seen[n] = new Map(); for (const [k, x] of v.$m) { const key = get(k); m.set(key, get(x)); } return m; } if ('$s' in v) { const s = seen[n] = new Set(); for (const x of v.$s) s.add(get(x)); return s; }
    if (Array.isArray(v) || '$a' in v) { const a = seen[n] = []; for (const x of v.$a || v) a.push(get(x)); for (const [k, x] of v.x || []) a[k] = get(x); return a; }
    const o = seen[n] = {}; for (const k of Object.keys(v)) if (k !== '__proto__') o[k] = get(v[k]); return o;
  }
  const had = new Set(j.all.map(([k]) => k)); if (!old) for (const k of Object.keys(S)) if (!SAME.has(k) && !had.has(k)) delete S[k]; for (const [k, v] of j.all) if (!SAME.has(k) && k !== '__proto__') S[k] = get(v); S.rng.state = j.dice; if (S.tale) S.cal = still(S.season);
  if (old) { S.players.forEach((p, i) => { learn(p, first.players[i] || first.players[0]); p.stats = {}; }); for (const e of S.ents) { const f = e.unit ? first.unit : first.house; if (f) for (const k of Object.keys(f)) if (!(k in e) && (f[k] === null || typeof f[k] !== 'object')) e[k] = typeof f[k] === 'number' ? 0 : f[k] || null; } } return S;
}

/**
 * The match S jumps to where the copy U stands, without becoming another thing: whoever draws it or looks at it goes on doing so. People and buildings that are
 * in both stay the things they were. Answers with what has changed on the land since, as news for the view.
 */
export function graft(S, U) {
  const news = [], N = S.N, stays = new Map(), fill = (o, v) => { for (const k of Object.keys(o)) if (!(k in v)) delete o[k]; return Object.assign(o, v); };
  for (let i = 0; i < N * N; i++) { const a = S.nodeK[i], b = U.nodeK[i]; if (a === b) continue; const x = i % N, y = (i - x) / N; if (a) news.push({ k: 'node', i, x, y }); if (b === MEAT) news.push({ k: 'meat', i, x, y, type: 'deer' }); else if (b) news.push({ k: 'grow', i, x, y }); /* only a recording goes back */ }
  let x0 = N, y0 = N, x1 = -1, y1 = -1; for (let i = 0; i < N * N; i++) if (S.terrain[i] !== U.terrain[i]) { const x = i % N, y = (i - x) / N; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } if (x1 >= 0) news.push({ k: 'ground', x0, y0, x1, y1 });
  for (const e of U.ents) { const o = S.byId.get(e.id); if (o && o.type === e.type) stays.set(e, o); } U.players.forEach((p, i) => { if (S.players[i]) stays.set(p, S.players[i]); });
  /** Everything that points to a copy points to the thing itself again. */
  const seen = new Set(), own = (v) => stays.get(v) || v, walk = (v) => {
    if (v === null || typeof v !== 'object' || ArrayBuffer.isView(v) || seen.has(v)) return; seen.add(v);
    if (v instanceof Map) { for (const [k, x] of [...v]) { walk(x); if (stays.has(x)) v.set(k, own(x)); } return; } if (v instanceof Set) { for (const x of [...v]) { walk(x); if (stays.has(x)) { v.delete(x); v.add(own(x)); } } return; }
    for (const k of Object.keys(v)) { const x = v[k]; walk(x); if (stays.has(x)) v[k] = own(x); }
  };
  const all = Object.keys(U).filter((k) => !SAME.has(k)), next = {}; for (const k of all) { walk(U[k]); next[k] = own(U[k]); } for (const [e, o] of stays) fill(o, e);
  for (const k of Object.keys(S)) if (!SAME.has(k) && !(k in next)) delete S[k]; for (const k of all) { const o = S[k], v = next[k]; if (ArrayBuffer.isView(v) && o?.constructor === v.constructor && o.length === v.length) o.set(v); else if (k === 'players') { S.players.length = v.length; v.forEach((p, i) => { S.players[i] = p; }); for (const i of [-1, -2]) if (v[i]) S.players[i] = v[i]; } else S[k] = v; }
  S.rng.state = U.rng.state; S.paths.forget(); return news;
}

// ── for the way there: pressed small, where the browser can ──
export const pipe = async (data, through) => new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(through)).arrayBuffer());
export async function press(text) { return typeof CompressionStream === 'undefined' ? '0' + text : '1' + b64(await pipe(new TextEncoder().encode(text), new CompressionStream('deflate-raw'))); }
export async function open(data) { return data[0] === '0' ? data.slice(1) : new TextDecoder().decode(await pipe(bytes(data.slice(1)), new DecompressionStream('deflate-raw'))); }
