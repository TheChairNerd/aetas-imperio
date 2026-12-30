// What a recorded match is made of. The simulation gives the same match for the same orders, so a recording holds the orders, turn by turn, and no pictures at all.
// Beside them lies a track for every person who played: where they looked, where their pointer was and what they had chosen, ten times a second. Only their own device
// knows that; it writes it down in pieces of half a minute, and the pieces are put together when the match is over (record.js, server/referee.js).
import { pipe, b64, bytes } from './snap.js';

/** So many turns lie in one piece of a track. */
export const PIECE = 300;
/** After the page was loaded anew a piece may be there in several parts: its number is its half minute times this, and the part. */
export const PARTS = 8;
/** What a pointer can be doing: there at all, over a bar instead of the land, pressed, pressed with the other button, drawing a box, a finger. */
export const HERE = 1, BAR = 2, DOWN = 4, OTHER = 8, BOX = 16, TOUCH = 32;
/** The pointer is written down from the middle of the screen, in parts of its height: so it lies right on every other screen as well. */
const DOTS = 512, SPOT = 32, WAY = 4096 / (Math.PI * 2), MOST = 240 /* of the chosen ones */;

// ── numbers in as few bytes as they need ──
const pen = () => { const a = [], u = (v) => { while (v > 127) { a.push((v % 128) | 128); v = Math.floor(v / 128); } a.push(v); }; return { u, i: (v) => u(v < 0 ? -v * 2 - 1 : v * 2), done: () => Uint8Array.from(a) }; };
const reader = (a) => { let at = 0; const u = () => { let v = 0, k = 1; for (;;) { if (at >= a.length) throw new Error('the track is cut off'); const b = a[at++]; v += (b & 127) * k; if (b < 128) return v; k *= 128; if (k > 2 ** 42) throw new Error('not a track'); } }; return { u, i: () => { const v = u(); return v % 2 ? -(v + 1) / 2 : v / 2; }, most: (n) => { const v = u(); if (v > n) throw new Error('not a track'); return v; } }; };

/** Writes one person's track. put(turn, sample) once a turn: { flags, x, y (from the middle, in heights of the screen), view: { x, z, dist, yaw }, aspect, fov, chosen: a set of numbers }.
 *  When a piece is full, piece(k, bytes) gets it. flush(): the piece as far as it goes. */
export function trackWriter(piece) {
  let k = -1, from = 0, rows = [], views = [], shapes = [], picks = [], view = null, held = null, shape = '', pick = '';
  const same = (a, b) => a && b && a.every((v, i) => v === b[i]);
  function flush() { if (k < 0 || !rows.length) return; piece(k, write({ from, rows, views, shapes, picks })); }
  return {
    put(turn, s) {
      const q = Math.floor(turn / PIECE); if (q !== k) { flush(); k = q; from = turn; rows = []; views = []; shapes = []; picks = []; view = held = null; shape = pick = ''; } while (from + rows.length < turn) rows.push([0, 0, 0]);
      rows.push([s.flags, Math.round(s.x * DOTS), Math.round(s.y * DOTS)]);
      const v = [Math.round(s.view.x * SPOT), Math.round(s.view.z * SPOT), Math.round(s.view.dist * SPOT), Math.round(s.view.yaw * WAY)]; if (!view || turn % 3 === 0) { if (!same(v, view)) { if (view && held.at !== views.at(-1)[0]) views.push([held.at, view]); /* it stood still until here */ views.push([turn, v]); view = v; } held = { at: turn }; }
      const f = Math.round(s.aspect * 1000) + '/' + Math.round(s.fov); if (f !== shape) { shape = f; shapes.push([turn, Math.round(s.aspect * 1000), Math.round(s.fov)]); }
      const ids = [...s.chosen].slice(0, MOST).sort((a, b) => a - b), w = ids.join(); if (w !== pick || !picks.length) { pick = w; picks.push([turn, ids]); }
    }, flush, /** The piece that is being written now. */ get at() { return k; },
  };
}
function write({ from, rows, views, shapes, picks }) {
  const p = pen(); p.u(1); p.u(from); p.u(rows.length); for (let i = 0; i < rows.length;) { let n = 1; while (i + n < rows.length && rows[i + n][0] === rows[i][0]) n++; p.u(rows[i][0]); p.u(n); i += n; } let x = 0, y = 0; for (const [f, a, b] of rows) if (f & HERE) { p.i(a - x); x = a; } for (const [f, , b] of rows) if (f & HERE) { p.i(b - y); y = b; }
  p.u(views.length); { let t = from, w = [0, 0, 0, 0]; for (const [n, v] of views) { p.u(n - t); t = n; v.forEach((q, i) => p.i(q - w[i])); w = v; } } p.u(shapes.length); { let t = from; for (const [n, a, f] of shapes) { p.u(n - t); t = n; p.u(a); p.u(f); } } p.u(picks.length); { let t = from; for (const [n, ids] of picks) { p.u(n - t); t = n; p.u(ids.length); let last = 0; for (const id of ids) { p.i(id - last); last = id; } } } return p.done();
}
/** A piece again: { from, to, flags, x, y, views: [[turn, x, z, dist, yaw]], shapes: [[turn, aspect, fov]], picks: [[turn, ids]] }. Throws when it is none. */
export function readPiece(a) {
  const r = reader(a); if (r.u() !== 1) throw new Error('a track of another kind'); const from = r.most(1e7), n = r.most(PIECE), flags = new Uint8Array(n), x = new Float32Array(n), y = new Float32Array(n); for (let i = 0; i < n;) { const f = r.most(63), m = r.most(n - i); if (!m) throw new Error('not a track'); flags.fill(f, i, i + m); i += m; }
  for (const to of [x, y]) { let v = 0; for (let i = 0; i < n; i++) if (flags[i] & HERE) to[i] = (v += r.i()) / DOTS; } const list = (most, f) => { let t = from; return Array.from({ length: r.most(most) }, () => [t += r.most(PIECE), ...f()]); }, w = [0, 0, 0, 0];
  const views = list(PIECE * 2, () => w.map((_, i) => (w[i] += r.i()) / (i === 3 ? WAY : SPOT))), shapes = list(PIECE, () => [Math.min(8, Math.max(0.2, r.u() / 1000)), Math.min(90, Math.max(10, r.u()))]), picks = list(PIECE, () => { let last = 0; return [Array.from({ length: r.most(MOST) }, () => (last += r.i()))]; }); return { from, to: from + n, flags, x, y, views, shapes, picks };
}

/** Bytes as text for the way and the shelf, pressed where the browser can. */
export async function squeeze(a) { return typeof CompressionStream === 'undefined' ? '0' + b64(a) : '1' + b64(await pipe(a, new CompressionStream('deflate-raw'))); }
export async function unsqueeze(t) { const a = bytes(t.slice(1)); return t[0] === '1' ? pipe(a, new DecompressionStream('deflate-raw')) : a; }

/** One person's track to look at. pieces: [[k, text]]. Those that cannot be read are left out. */
export async function readTrack(pieces) {
  const all = []; for (const [, text] of pieces) try { all.push(readPiece(await unsqueeze(text))); } catch (e) { console.warn('a piece of a track:', e.message); } const near = new Map(); for (const p of all) { const q = Math.floor(p.from / PIECE); (near.get(q) || near.set(q, []).get(q)).push(p); }
  const last = (l, t) => { let a = 0, b = l.length - 1; if (b < 0 || l[0][0] > t) return -1; while (a < b) { const m = (a + b + 1) >> 1; if (l[m][0] <= t) a = m; else b = m - 1; } return a; }, turnTo = (a, b) => { let d = b - a; d -= Math.round(d / 6.2831853) * 6.2831853; return d; };
  const at = (n) => near.get(Math.floor(n / PIECE))?.findLast((p) => n >= p.from && n < p.to) || null;
  return {
    size: all.length, /** The turns of the track, from the first to the last. */ get span() { return all.length ? [Math.min(...all.map((p) => p.from)), Math.max(...all.map((p) => p.to))] : [0, 0]; },
    /** t: a turn, also between two of them. Answers with { flags, x, y, view: { x, z, dist, yaw, aspect, fov }, chosen }, or null when nothing was written there. */
    look(t) {
      const n = Math.floor(t), p = at(n); if (!p) return null; const i = n - p.from, q = at(n + 1), j = q ? n + 1 - q.from : 0, u = t - n, on = p.flags[i] & HERE && q && q.flags[j] & HERE, k = last(p.views, t), a = p.views[k]; if (!a) return null; let b = p.views[k + 1] || q?.views[0]; if (b === a || (b && b[0] - a[0] > 3)) b = null;
      const f = b ? Math.min(1, (t - a[0]) / (b[0] - a[0])) : 0, mix = (c) => (b ? a[c] + (b[c] - a[c]) * f : a[c]), s = p.shapes[last(p.shapes, n)] || [0, 1.6, 30];
      return { flags: p.flags[i], x: p.x[i] + (on ? (q.x[j] - p.x[i]) * u : 0), y: p.y[i] + (on ? (q.y[j] - p.y[i]) * u : 0), view: { x: mix(1), z: mix(2), dist: mix(3), yaw: a[4] + (b ? turnTo(a[4], b[4]) * f : 0), aspect: s[1], fov: s[2] }, chosen: p.picks[last(p.picks, n)]?.[1] || [] };
    }, /** What the pointer did in one turn. */ flags(n) { const p = at(n); return p ? p.flags[n - p.from] : 0; },
  };
}

// ── putting a recording together ──
/** Turns that are there, as [from, to) one after the other without holes between them where they touch. */
const joined = (spans) => { const out = []; for (const [a, b] of [...spans].sort((p, q) => p[0] - q[0])) { const l = out.at(-1); if (l && a <= l[1]) l[1] = Math.max(l[1], b); else if (b > a) out.push([a, b]); } return out; };
/** Which turns are missing between the first of the match and the last one that is there. */
export const missing = (spans) => { let at = 0; const out = []; for (const [a, b] of joined(spans)) { if (a > at) out.push([at, a]); at = b; } return out; };
/** bits: what record.js has put on the shelf, in the order in which it was written. exact: the same pictures are the same everywhere (a match at a table), so whoever has all turns needs none of them. */
export function assemble(bits, exact = false) {
  let lines = new Map(), spans = [], roots = [], sums = new Map(); const tracks = {};
  for (const b of bits) {
    if (b.w === 'root') { const n = Math.ceil(b.tick / 2); for (const k of [...lines.keys()]) if (k >= n) lines.delete(k); for (const t of [...sums.keys()]) if (t >= b.tick) sums.delete(t); spans = spans.map(([p, q]) => [p, Math.min(q, n)]).filter(([p, q]) => q > p); roots = roots.filter((r) => r.tick < b.tick); roots.push({ tick: b.tick, data: b.data }); } // from here on it went another way, or a part of it was missed
    else if (b.w === 'log' || b.w === 'fill') { spans.push([b.from, b.to]); for (const [n, c] of JSON.parse(b.text)) if (b.w === 'log' || !lines.has(n)) lines.set(n, c); for (const [t, h] of b.sums || []) sums.set(t, h); }
    else if (b.w === 'track') (tracks[b.seat] ||= {})[b.k] = b.data;
  }
  spans = joined(spans); if (exact) { roots = roots.filter((r) => { const n = Math.ceil(r.tick / 2); return !spans.some(([a, b]) => a < n && n <= b); }); }
  return { spans, turns: spans.at(-1)?.[1] || 0, log: JSON.stringify([...lines].sort((a, b) => a[0] - b[0])), roots, sums: [...sums], tracks: Object.fromEntries(Object.entries(tracks).map(([s, l]) => [s, Object.entries(l).map(([k, d]) => [+k, d]).sort((a, b) => a[0] - b[0])])) };
}

// ── as a file ──
const MARK = 'aetas-tape', LARGE = 160e6; export const TAPE = 1;
/** t: a whole recording. One file that somebody else can open. */
export async function toFile(t) { const { star, own, ...rest } = t, text = new TextEncoder().encode(JSON.stringify({ kind: MARK, v: TAPE, ...rest })); return new Blob([typeof CompressionStream === 'undefined' ? text : await pipe(text, new CompressionStream('gzip'))], { type: 'application/octet-stream' }); }
/** Reads such a file. It may come from anybody, so nothing in it is believed: only what has the right form comes through. Throws when it is no recording. */
export async function fromFile(blob) {
  if (blob.size > LARGE / 4) throw new Error('large'); let a = new Uint8Array(await blob.arrayBuffer()); if (a[0] === 31 && a[1] === 139) { const out = []; let n = 0; const r = new Blob([a]).stream().pipeThrough(new DecompressionStream('gzip')).getReader(); for (;;) { const { value, done } = await r.read(); if (done) break; n += value.length; if (n > LARGE) { r.cancel(); throw new Error('large'); } out.push(value); } a = new Uint8Array(n); let k = 0; for (const p of out) { a.set(p, k); k += p.length; } } return sound(JSON.parse(new TextDecoder().decode(a)));
}
const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, word = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f<>]/g, '').slice(0, n) : '');
export function sound(t) {
  const bad = (why) => { throw new Error('no recording: ' + why); }; if (t?.kind !== MARK) bad('kind'); if (t.v !== TAPE) bad('version'); const s = t.setup; if (!s || typeof s !== 'object' || !int(s.seed, 0, 33554431) || !Array.isArray(s.players) || s.players.length < 1 || s.players.length > 16) bad('setup'); if (typeof s.map !== 'string' || typeof s.mode !== 'string') bad('setup');
  const players = s.players.map((p) => ({ name: word(p?.name, 24) || 'Somebody', realm: word(p?.realm, 20), team: int(p?.team, 0, 15) ? p.team : 0, ai: p?.ai ? word(p.ai, 12) : null, ...(p?.temper ? { temper: word(p.temper, 12) } : {}) })), spans = Array.isArray(t.spans) ? t.spans.filter((q) => Array.isArray(q) && int(q[0], 0, 1e7) && int(q[1], q[0], 1e7)).map((q) => [q[0], q[1]]) : []; if (!spans.length) bad('turns');
  if (typeof t.log !== 'string') bad('log'); const log = JSON.parse(t.log); if (!Array.isArray(log) || !log.every((l) => Array.isArray(l) && int(l[0], 0, 1e7) && Array.isArray(l[1]) && l[1].every((c) => c && typeof c === 'object' && typeof c.k === 'string'))) bad('orders');
  const roots = (Array.isArray(t.roots) ? t.roots : []).filter((r) => int(r?.tick, 0, 2e7) && typeof r.data === 'string').map((r) => ({ tick: r.tick, data: r.data })), tracks = {}; for (const [seat, l] of Object.entries(t.tracks || {})) if (int(+seat, 0, 15) && Array.isArray(l)) tracks[+seat] = l.filter((q) => Array.isArray(q) && int(q[0], 0, 40000) && typeof q[1] === 'string').map((q) => [q[0], q[1]]);
  return { id: word(t.id, 60).replace(/[^\w-]/g, '') || 'tape', key: '', at: int(t.at, 0, 4e12) ? t.at : 0, rules: word(t.rules, 24).replace(/[^\w]/g, ''), build: word(t.build, 24).replace(/[^\w]/g, ''), setup: { ...s, players }, seat: int(t.seat, -1, 15) ? t.seat : -1, spans: joined(spans), turns: joined(spans).at(-1)[1], over: t.over && typeof t.over === 'object' ? { team: int(t.over.team, -1, 99) ? t.over.team : -1, how: word(t.over.how, 16) } : null, log: t.log, roots, sums: (Array.isArray(t.sums) ? t.sums : []).filter((q) => Array.isArray(q) && int(q[0], 0, 2e7) && Number.isFinite(q[1])), tracks };
}
