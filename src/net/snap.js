// A picture of a whole match at one moment, small enough to send: whoever comes to watch late goes on from there, instead of
// playing everything again from the first day. It has to be exact to the last digit, or the copy goes its own way.
// Everything in the simulation is plain data except the ways (paths.js), which are only remembered, and the dice, which are one number.
// It is taken just before the turn that carries the order { k: 'look' }: with it every device forgets its ways at the same moment.
import { createSim } from '../sim/sim.js';

/** What follows from the setup alone, and is never changed afterwards. */
const SAME = new Set(['paths', 'rng', 'rule', 'cal', 'height']), KINDS = { Uint8Array, Int32Array, Float32Array, Uint16Array, Int16Array, Uint32Array, Int8Array, Float64Array };
const b64 = (u) => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); }, bytes = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));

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
/** The match again, ready to go on. setup: what createSim takes. */
export function unpack(text, setup) {
  const j = JSON.parse(text), S = createSim(setup); let seen = [];
  function get(v) {
    if (v === null || typeof v !== 'object') return v; if ('$n' in v) return Number(v.$n); if ('$u' in v) return undefined; if ('$r' in v) return seen[v.$r]; if ('$p' in v) { const was = seen; seen = []; const p = get(v.$p); seen = was; return p; } const n = seen.length; seen.push(null);
    if ('$t' in v) { const b = bytes(v.d); return (seen[n] = new KINDS[v.$t](b.buffer)); } if ('$m' in v) { const m = seen[n] = new Map(); for (const [k, x] of v.$m) { const key = get(k); m.set(key, get(x)); } return m; } if ('$s' in v) { const s = seen[n] = new Set(); for (const x of v.$s) s.add(get(x)); return s; }
    if (Array.isArray(v) || '$a' in v) { const a = seen[n] = []; for (const x of v.$a || v) a.push(get(x)); for (const [k, x] of v.x || []) a[k] = get(x); return a; }
    const o = seen[n] = {}; for (const k of Object.keys(v)) if (k !== '__proto__') o[k] = get(v[k]); return o;
  }
  const had = new Set(j.all.map(([k]) => k)); for (const k of Object.keys(S)) if (!SAME.has(k) && !had.has(k)) delete S[k]; for (const [k, v] of j.all) if (!SAME.has(k) && k !== '__proto__') S[k] = get(v); S.rng.state = j.dice; return S;
}

// ── for the way there: pressed small, where the browser can ──
const pipe = async (data, through) => new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(through)).arrayBuffer());
export async function press(text) { return typeof CompressionStream === 'undefined' ? '0' + text : '1' + b64(await pipe(new TextEncoder().encode(text), new CompressionStream('deflate-raw'))); }
export async function open(data) { return data[0] === '0' ? data.slice(1) : new TextDecoder().decode(await pipe(bytes(data.slice(1)), new DecompressionStream('deflate-raw'))); }
