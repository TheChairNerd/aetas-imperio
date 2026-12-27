// Keeps the block models that were built, and has new ones built in workers. One yard for the whole program: a building that two matches need is built once.
import * as THREE from 'three/webgpu';
import { make, nameOf } from '../blocks/make.js';

const shelf = new Map(), line = [], waiting = new Map(), men = []; let count = 0, clock = 0, last = 0;
const MEN = Math.max(1, Math.min(3, (globalThis.navigator?.hardwareConcurrency || 4) - 2));
function hire() { while (men.length < MEN) { const m = { busy: 0, w: null }; try { m.w = new Worker(new URL('../blocks/worker.js', import.meta.url), { type: 'module' }); m.w.onmessage = ({ data }) => { m.busy--; const e = waiting.get(data.n); waiting.delete(data.n); if (e) { if (data.wrong) console.warn('Could not build ' + e.name, data.wrong); finish(e, data.m || null); } pump(); }; m.w.onerror = (x) => { console.warn('No worker for buildings', x.message); m.dead = true; for (const [n, e] of waiting) if (e.man === m) { waiting.delete(n); line.unshift(e); } pump(); }; } catch { m.dead = true; } men.push(m); } }
const geo = (o) => { if (!o) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(o.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(o.nor, 4, true)); g.setAttribute('aPaint', new THREE.BufferAttribute(o.col, 4, true)); g.setAttribute('aPane', new THREE.BufferAttribute(o.pan, 4, true)); if (o.chunk) g.setAttribute('aChunk', new THREE.BufferAttribute(o.chunk, 4)); if (o.index) g.setIndex(new THREE.BufferAttribute(o.index, 1)); g.computeBoundingBox(); g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere()); return g; };
function finish(e, m) {
  e.ready = true; if (m) { e.solid = geo(m.solid); e.clear = geo(m.clear); e.broken = geo(m.broken); e.heap = geo(m.heap); if (e.broken) e.broken.boundingSphere.radius *= 1.4; Object.assign(e, { fumes: m.fumes, green: m.green, tall: m.tall, high: m.high, w: m.w, d: m.d, tris: m.tris, jets: m.jets, gear: m.gear }); if (m.air) { const a = m.air, [x, y, z] = a.size, t = new THREE.Data3DTexture(a.data, x, y, z); t.format = THREE.RGFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; e.air = t; e.lo = new THREE.Vector4(...a.lo, a.step); e.size = new THREE.Vector3(x, y, z); } } else e.wrong = true;
  for (const f of e.then.splice(0)) f(e);
}
function pump() { hire(); while (line.length) { const m = men.filter((q) => !q.dead).sort((a, b) => a.busy - b.busy)[0]; if (!m) { const e = line.shift(); try { finish(e, make(e.q)); } catch (x) { console.warn(x); finish(e, null); } continue; } if (m.busy > 1) return; const e = line.shift(), n = ++count; m.busy++; e.man = m; waiting.set(n, e); m.w.postMessage({ n, q: e.q }); } }
/** One building, or the promise of one: { ready, solid, clear, air, fumes, green, tall … }. soon = before the others. */
export function order(q, soon = false) {
  const name = nameOf(q) + (q.broken ? '|broken' + (q.seed || 1) : ''); let e = shelf.get(name); if (!e) { e = { name, q, ready: false, then: [], refs: 0, used: ++clock }; shelf.set(name, e); soon ? line.unshift(e) : line.push(e); pump(); } else if (soon && !e.ready) { const i = line.indexOf(e); if (i > 0) { line.splice(i, 1); line.unshift(e); } } e.used = ++clock; return e;
}
export const whenReady = (e) => (e.ready ? Promise.resolve(e) : new Promise((r) => e.then.push(r)));
export const pending = () => line.length + waiting.size;
export const hold = (e) => { e.refs++; return e; };
/** How much room one takes on the shelf: a whole building 1, a ramp or a door next to nothing. */
const bulk = (e) => (e.tris === undefined ? 1 : Math.min(1, 0.06 + e.tris / 6000));
/** Gives one back. What nobody has used for long goes when the shelf is full. */
export function release(e, most = 260) { e.refs--; if (shelf.size <= most || clock - last < 24) return; last = clock; let over = -most; for (const o of shelf.values()) over += bulk(o); for (const o of [...shelf.values()].filter((x) => x.ready && x.refs <= 0).sort((a, b) => a.used - b.used)) { if (over <= 0) break; over -= bulk(o); shelf.delete(o.name); for (const g of [o.solid, o.clear, o.broken, o.heap, o.leaves]) g?.dispose(); o.air?.dispose(); } }
