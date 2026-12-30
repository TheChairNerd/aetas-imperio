// From a wish to something the graphics card can take: builds the block model, dresses its yard, joins equal corners and measures the air round it.
// Runs in a worker (worker.js), so that a new age never makes the picture stop. q = { key, a, r, p, l, v, team, bare }.
import { block, shatter, ribs, heap, follows, BLOCKS } from './index.js';
import { airOf } from './air.js';
import { prop, isProp } from './props.js';

/** Two wishes that look the same get the same name. */
export function nameOf(q) { if (isProp(q.key)) return [q.key, q.a, q.l || '-', q.v || 0, ...(q.key === 'x.nuke' || q.key === 'x.mender' ? [q.team] : [])].join('|'); const f = follows(q.key, q.a), region = f === 'region' || f === 'both', line = q.a > 5 && (f === 'line' || f === 'both'); return [q.key, q.a, region ? q.r + q.p : '-', line ? q.l : '-', q.key === 'cottage' || q.key.startsWith('rail') ? q.v || 0 : (q.v || 0) % 3, q.team, q.bare ? 1 : 0, q.m ?? '-', q.part || '-'].join('|'); }

/** Corners that are the same in everything are kept once. */
export function joined(o) {
  if (!o) return null; const n = o.tris * 3, { pos, nor, col, pan } = o, map = new Map(), index = new Uint32Array(n), from = new Uint32Array(n), P = new Int32Array(pos.buffer, pos.byteOffset, n * 3), C = new Int32Array(col.buffer, col.byteOffset, n), N = new Int32Array(nor.buffer, nor.byteOffset, n), G = new Int32Array(pan.buffer, pan.byteOffset, n); let m = 0;
  // only the two triangles of one face share corners, so it is enough to look a few corners back
  for (let i = 0; i < n; i++) { let hit = -1; for (let j = m - 1; j >= 0 && j > m - 7; j--) { const k = from[j]; if (P[k * 3] === P[i * 3] && P[k * 3 + 1] === P[i * 3 + 1] && P[k * 3 + 2] === P[i * 3 + 2] && N[k] === N[i] && C[k] === C[i] && G[k] === G[i]) { hit = j; break; } } if (hit < 0) { hit = m; from[m++] = i; } index[i] = hit; }
  const out = { pos: new Float32Array(m * 3), nor: new Int8Array(m * 4), col: new Uint8Array(m * 4), pan: new Uint8Array(m * 4), index: m < 65536 ? Uint16Array.from(index) : index, tris: o.tris }; for (let j = 0; j < m; j++) { const k = from[j]; for (let i = 0; i < 3; i++) out.pos[j * 3 + i] = pos[k * 3 + i]; for (let i = 0; i < 4; i++) { out.nor[j * 4 + i] = nor[k * 4 + i]; out.col[j * 4 + i] = col[k * 4 + i]; out.pan[j * 4 + i] = pan[k * 4 + i]; } } return out;
}
const top = (o) => { let h = 0; if (o) for (let i = 1; i < o.pos.length; i += 3) h = Math.max(h, o.pos[i]); return h; };

export function make(q) {
  const thing = isProp(q.key), b = thing ? prop(q) : block(q.key, q, q.team), [w, , , d = w] = thing || q.m !== undefined ? [1, 0, 0, 1] : BLOCKS[q.key];
  if (q.broken) { const s = shatter(b, q.seed || 1), r = b.frames.length ? ribs(b.frames) : null; if (r) { const n = r.tris * 3, c = new Float32Array(n * 4); for (let i = 0; i < n; i += 3) { const k = Math.floor(i / 3 / 14); let x = 0, y = 0, z = 0; for (let j = 0; j < 3; j++) { x += r.pos[(i + j) * 3] / 3; y += r.pos[(i + j) * 3 + 1] / 3; z += r.pos[(i + j) * 3 + 2] / 3; } for (let j = 0; j < 3; j++) c.set([x, y, z, 1.6 + (k % 5) * 0.1], (i + j) * 4); } r.chunk = c; } return { broken: join([s, r]), high: s.high, heap: joined(heap(b, w, d, q.seed || 1)) }; }
  if (!b.solid) return { solid: null, clear: null, air: null, fumes: [], green: [], tall: 0, w, d, tris: 0 }; // a ship without a ramp has an empty part
  return { solid: joined(b.solid), clear: joined(b.clear), air: airOf(b.solid.pos, b.solid.tris), fumes: b.fumes, green: b.green || [], tall: Math.max(top(b.solid), top(b.clear)), w, d, tris: b.tris, jets: b.jets, gear: b.gear };
}
/** Pieces and rafters in one list: one thing to draw. */
function join(list) { const all = list.filter(Boolean), n = all.reduce((s, o) => s + o.tris, 0), o = { pos: new Float32Array(n * 9), nor: new Int8Array(n * 12), col: new Uint8Array(n * 12), pan: new Uint8Array(n * 12), chunk: new Float32Array(n * 12), tris: n }; let t = 0; for (const a of all) { o.pos.set(a.pos, t * 9); o.nor.set(a.nor, t * 12); o.col.set(a.col, t * 12); if (a.pan) o.pan.set(a.pan, t * 12); o.chunk.set(a.chunk, t * 12); t += a.tris; } return o; }
/** Everything in it that can be handed over instead of copied. */
export const goods = (m) => { const l = []; for (const o of [m.solid, m.clear, m.broken, m.heap]) if (o) for (const k in o) if (ArrayBuffer.isView(o[k])) l.push(o[k].buffer); if (m.air) l.push(m.air.data.buffer); return [...new Set(l)]; };
