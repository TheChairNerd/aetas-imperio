// Stones, rock faces, arches, needles, waterfalls and single plants: whatever is set down one by one in the map editor, and the stones that lie about in every land.
// The rocks are light bodies with the relief, paint and open sky of a much finer carved one (tools/art/wildstone.py). They take the colour of the rock of their land,
// moss or dust gathers on what lies flat, earth clings to their foot, and near the water they are dark. The plants are photographs from all round (round.js).
import * as THREE from 'three/webgpu';
import { attribute, texture, uv, varying, positionGeometry, positionWorld, normalViewGeometry, normalWorldGeometry, transformNormalToView, vec2, vec3, float, mix, smoothstep, abs, max, length, normalize } from 'three/tsl';
import { TEX, GROUND, loadNature, plantBook, exactly } from './textures.js';
import { STONES, GREENS } from '../sim/nature.js';
import { ROCKS } from './cliff.js';
import { WATER, MIRROR } from './water.js';
import { earthen } from './paint.js';
import { createRounds } from './round.js';
import { seasons } from './woods.js';
import { plainly, tone } from './plain.js';

const SQUARE = 24, HIGH = new Set(['wall', 'needle', 'arch', 'falls']), any = (a, b = 0) => { const v = Math.sin(a * 12.9898 + b * 78.233 + 4.7) * 43758.5453; return v - Math.floor(v); };

function stoneMaterial(C, Q, air, paint, brook) {
  if (Q.plain) return plainly(C, new THREE.MeshStandardNodeMaterial(), tone('cliff'));
  const T = TEX.nature, { shade, snowed, calm: n } = C, [a, b, green] = ROCKS[air] || ROCKS[''], m = new THREE.MeshStandardNodeMaterial({ roughness: 0.93, metalness: 0 }), q = uv(), way = attribute('iTurn', 'vec4'), p = positionWorld, plain = Q.least;
  const t = exactly(T.normal, q).rgb.mul(2).sub(1).toVar(), w = varying(way), N = plain ? normalWorldGeometry : normalize(vec3(t.x.mul(w.x).add(t.z.mul(w.y)), t.y, t.z.mul(w.x).sub(t.x.mul(w.y)))), sky = texture(T.sky, q).r, rgb = texture(T.colour, q).rgb, low = varying(positionGeometry.y.mul(way.z));
  const patch = n(p.xz.mul(0.037)), grit = n(p.xz.mul(0.83).add(p.y.mul(0.37))), band = n(vec2(p.y.mul(0.55).add(p.x.add(p.z).mul(0.04)), w.w.mul(0.7).add(0.37)));
  let c = rgb.mul(1.95).mul(mix(vec3(...b), vec3(...a), smoothstep(0.30, 0.70, band.r.mul(0.55).add(patch.a.mul(0.45))))).mul(w.w.mul(0.22).add(0.90)), earth = vec3(...paint.air.dust).mul(0.24);
  if (!plain) {
    const E = earthen(C, paint), turf = green > 0.05 ? mix(texture(TEX.ground, p.xz.mul(0.23)).depth(GROUND.lush).rgb, texture(TEX.ground, p.xz.mul(0.19)).depth(GROUND.dry).rgb, smoothstep(0.35, 0.7, patch.a).mul(air === 'steppe' || air === 'south' ? 0.85 : 0.3)).mul(air === 'jungle' || air === 'tropic' ? vec3(0.62, 0.74, 0.50) : vec3(0.86, 0.88, 0.76)) : E.dust;
    const flat = N.y.add(grit.a.sub(0.5).mul(0.45)), lies = smoothstep(0.66, 0.92, flat).mul(smoothstep(0.35, 0.75, sky)).mul(smoothstep(0.40, 0.60, n(p.xz.mul(0.41).add(p.y.mul(0.2))).a.add(green * 0.24 - 0.10))); earth = mix(turf, E.dust, smoothstep(0.35, 0.60, E.mark.g.add(grit.r.sub(0.5).mul(0.6)).add(0.1)));
    if (green > 0.05) { c = mix(c, vec3(0.115, 0.15, 0.045).mul(rgb.g.mul(4.2).add(0.15)), smoothstep(0.46, 0.70, n(p.xz.mul(0.27).add(p.y.mul(0.33))).r.add(N.y.mul(0.20))).mul(0.30 + green * 0.35)); c = mix(c, turf, lies.mul(Math.min(0.85, 0.30 + green * 0.6))); } else c = mix(c, E.dust.mul(1.02), lies.mul(0.8));
  }
  // Earth has been washed against the foot, and it is damp and dark where the stone goes into the ground.
  const foot = smoothstep(0.15, 0.01, low.add(grit.a.sub(0.5).mul(0.20)).add(rgb.g.sub(0.2).mul(0.25))); c = mix(c, earth.mul(0.80), foot.mul(0.9)).mul(smoothstep(WATER + 0.17, WATER + 0.03, p.y).mul(0.5).oneMinus());
  if (brook) { const wet = smoothstep(0.78, 0.40, abs(varying(positionGeometry.x)).add(grit.r.sub(0.5).mul(0.35))).mul(smoothstep(-1.5, -0.4, varying(positionGeometry.z))); c = c.mul(mix(vec3(1), vec3(0.52, 0.56, 0.52), wet)); m.roughnessNode = mix(float(0.93), float(0.34), wet); }
  m.colorNode = shade(snowed(c, 1, 0.3, N.y)).mul(sky.mul(0.42).add(0.58)); m.aoNode = sky; if (!plain) m.normalNode = transformNormalToView(N).normalize(); else m.normalNode = normalViewGeometry; return m;
}

// ── falling water ──
/** The path of the water over its rock: along the brook bed to the rim, then down, never back into the stone. */
function course(rock) {
  { const p = rock.attributes.position; for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i)) < 0.50 && p.getY(i) > 1.94 && p.getZ(i) > -1.2) p.setY(i, 1.94 + (p.getY(i) - 1.94) * 0.12); p.needsUpdate = true; rock.computeBoundingSphere(); } // the brook has worn its bed even
  const probe = new THREE.Mesh(rock, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), ray = new THREE.Raycaster(), hit = (ox, oy, oz, dx, dy, dz) => { ray.set(new THREE.Vector3(ox, oy, oz), new THREE.Vector3(dx, dy, dz)); return ray.intersectObject(probe)[0]?.point; };
  const COLS = 11, bedAt = (x, z) => hit(x, 4, z, 0, -1, 0)?.y ?? -9, front = (x, y) => hit(x, y, 4, 0, 0, -1)?.z ?? -9; const P = [], F = [], I = []; let rows = 0, foot = 0;
  const U = Array.from({ length: COLS }, (_, i) => i / (COLS - 1) * 2 - 1), across = (f) => U.map((u) => f(u * 0.34)).filter((v) => v > -5), mean = (l) => l.reduce((p, q) => p + q, 0) / Math.max(1, l.length), line = [];
  let rim = -0.2; for (let z = 0.9; z > -1; z -= 0.05) if (mean(across((x) => bedAt(x, z))) > 1.7) { rim = z; break; }
  // Level from side to side: the stone beside it gives the brook its edge.
  let y = 2.2; for (let k = 0; k < 8; k++) { const z = -1.35 + (rim + 1.35) * k / 7, l = across((x) => bedAt(x, z)).sort((p, q) => p - q); y = Math.min(y, Math.max(1.6, (l.at(-1) ?? y) + 0.045)); line.push([y, z, 0, 0.50]); }
  const top = y; let z = rim; for (let k = 1; k <= 18; k++) { const t = k / 18, h = top * (1 - t * t * 0.45 - t * 0.55); z = Math.max(z, ...across((x) => front(x, Math.max(0.03, h)) + 0.045), rim + 0.05 + 0.30 * Math.sqrt(t)); line.push([Math.max(0.02, h), Math.min(z, 1.3), t, 0.42 + 0.14 * t]); } foot = line.at(-1)[1]; rows = line.length;
  // How long a drop has been under way at each place: it creeps in the bed and rushes at the end, and so the streaks grow longer by themselves.
  for (const u of U) { let s = 0; line.forEach(([h, z, t, w], k) => { if (k) s += Math.hypot(h - line[k - 1][0], z - line[k - 1][1]) / Math.sqrt(0.36 + 9 * Math.max(0, top - (h + line[k - 1][0]) / 2)); P.push(u * w, h - 0.05 * u * u * t, z + t * 0.07 * (1 - u * u)); F.push(u, s, t); }); }
  for (let i = 0; i < COLS - 1; i++) for (let k = 0; k < rows - 1; k++) { const a = i * rows + k, b = a + rows; I.push(a, a + 1, b, b, a + 1, b + 1); } probe.material.dispose();
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aFlow', new THREE.Float32BufferAttribute(F, 3)); g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere(); return { g, foot };
}
function waters(C, foot) {
  const { U, n, shade } = C, T = U.time, f = attribute('aFlow', 'vec3'), id = varying(positionWorld.x.sub(positionGeometry.x).mul(0.37)), age = f.y.sub(T), a = n(vec2(f.x.mul(0.62).add(id), age.mul(0.34))), b = n(vec2(f.x.mul(1.35).add(id.mul(1.7)), age.mul(0.55).add(0.37))), streak = a.r.mul(0.55).add(b.a.mul(0.45)), white = smoothstep(0.34, 0.66, streak.add(f.z.mul(0.13)));
  const run = new THREE.MeshStandardNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, metalness: 0 }); run.roughnessNode = mix(float(0.12), float(0.6), white); run.colorNode = shade(mix(vec3(0.10, 0.19, 0.19), vec3(0.76, 0.84, 0.87), white.mul(mix(float(0.16), float(1), smoothstep(0, 0.12, f.z))))); run.opacityNode = smoothstep(1.0, 0.66, abs(f.x).add(b.r.sub(0.5).mul(0.5))).mul(mix(float(0.86), white.mul(0.62).add(0.34), smoothstep(0, 0.25, f.z))).mul(smoothstep(0, 0.6, f.y));
  // The basin: still and dark at its edge, boiling where the water comes down.
  const at = positionGeometry.xz, r = length(at), hub = length(at.sub(vec2(0, foot - 1.12)).mul(vec2(0.85, 1.5))), ring = n(vec2(hub.mul(0.62).sub(T.mul(0.13)), id.add(at.x.mul(0.25)))).r, boil = smoothstep(0.95, 0.10, hub.add(n(at.mul(0.55).add(vec2(T.mul(0.05), T.mul(-0.09)))).a.sub(0.5).mul(1.1))), froth = max(boil, smoothstep(0.60, 0.72, ring).mul(smoothstep(1.25, 0.3, hub)).mul(0.55));
  const pool = new THREE.MeshStandardNodeMaterial({ transparent: true, depthWrite: false, metalness: 0 }); pool.colorNode = shade(mix(vec3(0.055, 0.125, 0.12), vec3(0.78, 0.86, 0.88), froth)); pool.roughnessNode = mix(float(0.07), float(0.7), froth); const wave = n(at.mul(0.7).add(vec2(T.mul(0.06), T.mul(0.11)))); pool.normalNode = transformNormalToView(vec3(wave.r.sub(0.5).mul(0.5), 1, wave.a.sub(0.5).mul(0.5))).normalize(); pool.opacityNode = smoothstep(1.0, 0.80, r.add(n(at.mul(0.31).add(id)).r.sub(0.5).mul(0.34))).mul(0.90);
  const spray = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false }), o = uv().sub(0.5).mul(2), puff = n(uv().mul(0.42).add(vec2(id, T.mul(-0.10)))); spray.colorNode = shade(vec3(0.80, 0.87, 0.90)); spray.opacityNode = smoothstep(1, 0.1, length(o)).mul(smoothstep(0.35, 0.75, puff.r.mul(0.6).add(puff.a.mul(0.4)))).mul(0.42);
  return { run, water: pool, spray };
}

export function createNature({ scene, S, C, Q, land }) {
  const group = new THREE.Group(), greens = new THREE.Group(), rocks = new Map(), stock = new Map(), brooks = new Map(), plants = new Map(), air = S.air || ''; group.name = 'nature'; scene.add(group, greens); let T = null, mat = null, brook = null, fall = null, gone = false, asked = false, tiny = false;
  const M = new THREE.Matrix4(), v3 = new THREE.Vector3(), q4 = new THREE.Quaternion(), s3 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  /** A stone lies on the lowest ground under it, so that nothing hangs in the air; in the water it still looks out. */
  const ground = (name, x, y, size) => { const r = (STONES[name]?.room || 0.3) * size * 0.62, h = land.heightAt(x, y); let l = h; for (let i = 0; i < 8; i++) l = Math.min(l, land.heightAt(x + Math.cos(i * 0.785) * r, y + Math.sin(i * 0.785) * r)); return Math.max(l * 0.7 + h * 0.3, WATER - 0.10) - 0.02 * size; };

  const lies = (o, n) => { for (const [u, v, r] of [...(STONES[o.name]?.solid || [[0, 0, (STONES[o.name]?.room || 0.3) * 0.72]]), ...(o.name === 'falls' ? [[0, 1.12, 0.98]] : [])]) { const c = Math.cos(o.turn), s = Math.sin(o.turn); land.bald?.(o.x + (u * c + v * s) * o.size, o.y + (v * c - u * s) * o.size, r * o.size + 0.05, n); } };

  // ── rocks: one body for all of a kind in a square of the land ──
  function room(k, name, n) {
    const old = k.mesh, b = T.geo[name], g = new THREE.BufferGeometry(); for (const a in b.attributes) g.setAttribute(a, b.attributes[a]); g.setIndex(b.index); g.boundingSphere = b.boundingSphere; k.size = n; k.turn = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); g.setAttribute('iTurn', k.turn);
    const m = k.mesh = new THREE.InstancedMesh(g, name === 'falls' ? (brook ||= stoneMaterial(C, Q, air, land.paint, true)) : (mat ||= stoneMaterial(C, Q, air, land.paint, false)), n); m.name = 'nature'; m.castShadow = m.receiveShadow = true; k.high = HIGH.has(name); if (k.high) m.layers.enable(MIRROR); if (old) { m.instanceMatrix.array.set(old.instanceMatrix.array); k.turn.array.set(old.geometry.attributes.iTurn.array); group.remove(old); old.geometry.dispose(); old.dispose(); } group.add(m);
  }
  /** The ground under a basin is made even, or the water would lie askew. */
  const dip = (o) => { if (o.name !== 'falls') return; const c = Math.cos(o.turn), s = Math.sin(o.turn), w = Math.ceil(2.1 * o.size), x = o.x + 1.12 * s * o.size, y = o.y + 1.12 * c * o.size; o.pool = land.level ? land.level(Math.round(x - w / 2), Math.round(y - w / 2), w) : land.heightAt(x, y); for (const [id, q] of rocks) if (q !== o && q.k && Math.hypot(q.x - x, q.y - y) < w + 2) { write(q.k, q.k.list.indexOf(id), q); sent(q.k); } };
  function write(k, i, o) { const y = o.h = ground(o.name, o.x, o.y, o.size); k.mesh.setMatrixAt(i, M.compose(v3.set(o.x, y, o.y), q4.setFromAxisAngle(UP, o.turn), s3.setScalar(o.size))); k.turn.setXYZW(i, Math.cos(o.turn), Math.sin(o.turn), o.size, any(o.x, o.y)); }
  const sent = (k) => { k.mesh.count = k.list.length; k.mesh.visible = k.list.length > 0 && (k.high || !away); k.mesh.instanceMatrix.needsUpdate = k.turn.needsUpdate = true; if (k.list.length) k.mesh.computeBoundingSphere(); };
  function stand(id, o) { const key = `${o.name}.${o.x / SQUARE | 0}.${o.y / SQUARE | 0}`; let k = stock.get(key); if (!k) stock.set(key, k = { list: [], mesh: null, size: 0 }); if (k.list.length >= k.size) room(k, o.name, Math.max(4, k.size * 2)); k.list.push(id); o.k = k; dip(o); write(k, k.list.length - 1, o); sent(k); lies(o, 1); if (o.name === 'falls') flow(id, o); }
  function lift(id) { const o = rocks.get(id), k = o?.k; if (!k) return; const i = k.list.indexOf(id), last = k.list.pop(); if (last !== id) { k.list[i] = last; write(k, i, rocks.get(last)); } o.k = null; sent(k); lies(o, -1); dry(id); }
  function wanted() { if (asked) return; asked = true; loadNature().then((t) => { if (gone) return; T = t; for (const [id, o] of rocks) if (!o.k) stand(id, o); }, (e) => { console.warn('No stones', e.message); asked = false; }); }

  // ── waterfalls: moving water, a basin with stones round it, and spray ──
  function flow(id, o) {
    if (!fall) { const { g, foot } = course(T.geo.falls); fall = { g, foot, pool: new THREE.RingGeometry(0.001, 1, 40, 6).rotateX(-Math.PI / 2), ...waters(C, foot) }; }
    const w = new THREE.Group(), run = new THREE.Mesh(fall.g, fall.run), basin = new THREE.Mesh(fall.pool, fall.water), list = [run, basin]; basin.position.set(0, (o.pool - o.h) / o.size + 0.05, 1.12); w.userData.basin = basin; basin.scale.set(1.12, 1, 0.86); basin.renderOrder = 1; run.renderOrder = 2;
    if (Q.level !== 'low') for (let i = 0; i < 3; i++) { const s = new THREE.Sprite(fall.spray); s.position.set((i - 1) * 0.34, 0.26 + (i % 2) * 0.12, fall.foot + 0.10); s.scale.set(1.0, 0.72, 1); s.renderOrder = 3; list.push(s); }
    w.add(...list); w.position.set(o.x, o.h, o.y); w.rotation.y = o.turn; w.scale.setScalar(o.size); group.add(w); brooks.set(id, w);
    if (!o.ring) { o.ring = true; const c = Math.cos(o.turn), s = Math.sin(o.turn); for (let i = 0; i < 9; i++) { const a = -0.25 + i / 8 * 3.64, r = 0.94 + any(o.x, i) * 0.16, u = Math.cos(a) * 1.18 * r, z = 1.12 + Math.sin(a) * 0.90 * r; put(`${id}~${i}`, ['round', 'pebble', 'river', 'pebble', 'hewn'][Math.floor(any(o.y, i + 3) * 5)], o.x + (u * c + z * s) * o.size, o.y + (z * c - u * s) * o.size, any(o.x + i, o.y) * 6.283, o.size * (0.26 + any(i, o.x) * 0.26)); } }
  }
  function dry(id) { const w = brooks.get(id); if (w) { brooks.delete(id); group.remove(w); } }

  // ── plants ──
  let all = null, bed = null, book = null, turn = 0; const slots = [];
  const sow = (i, o) => { const [, tree] = GREENS[o.name].of, k = GREENS[o.name].tall * o.size / book.trees[tree].tall, id = any(o.x * 1.7, o.y); bed.set(i, { name: tree, x: o.x, y: Math.max(land.heightAt(o.x, o.y), WATER - 0.05) - 0.03, z: o.y, w: k * (0.94 + id * 0.12), h: k, id, dense: 0, blossom: false }); };
  function harvest() { all?.drop(); all = bed = null; book?.colour.dispose(); book?.way.dispose(); book = null; }
  function plant() {
    const names = [...new Map([...plants.values()].map((o) => [GREENS[o.name].of.join('/'), GREENS[o.name].of])).values()]; if (!names.length) { turn++; harvest(); slots.length = 0; return; }
    if (book && names.every((n) => book.trees[n[1]])) { let i = 0; for (const o of plants.values()) sow(i++, o); bed.count(i); return; }
    const mine = ++turn; plantBook(names).then((b) => { if (gone || mine !== turn) { b.colour.dispose(); b.way.dispose(); return; } harvest(); book = b; all = createRounds(greens, C, Q, b, seasons()); bed = all.bed(1300, new THREE.Vector3(C.N / 2, 0, C.N / 2), C.N); plant(); }, (e) => console.warn('No plants', e.message));
  }
  let soon = 0; const later = () => { clearTimeout(soon); soon = setTimeout(() => { if (!gone) plant(); }, 30); };

  function put(id, name, x, y, way, size = 1) { if (rocks.has(id) || plants.has(id)) return; if (GREENS[name]) { plants.set(id, { name, x, y, size }); later(); return; } const o = { name, x, y, turn: way, size, k: null }; rocks.set(id, o); if (T) stand(id, o); else wanted(); }
  function away(id) { if (plants.delete(id)) { later(); return; } const o = rocks.get(id); if (!o) return; lift(id); rocks.delete(id); if (o.ring) for (let i = 0; i < 9; i++) away(`${id}~${i}`); }
  return {
    /** From very far up only the great pieces are drawn: rock faces, arches, waterfalls. */ far(on) { if (on === tiny) return; tiny = on; for (const k of stock.values()) if (k.mesh) k.mesh.visible = k.list.length > 0 && (k.high || !tiny); },
    put, away, get count() { return rocks.size + plants.size; }, get ready() { return (!rocks.size || !!T) && (!plants.size || !!bed); },
    /** The ground has changed: everything lies down anew. */
    again(id) { const o = rocks.get(id); if (o?.k) { dip(o); write(o.k, o.k.list.indexOf(id), o); sent(o.k); { const w = brooks.get(id); if (w) { w.position.set(o.x, o.h, o.y); w.userData.basin.position.y = (o.pool - o.h) / o.size + 0.05; } } if (o.ring) for (let i = 0; i < 9; i++) this.again(`${id}~${i}`); } else if (plants.has(id)) later(); },
    dispose() { gone = true; clearTimeout(soon); harvest(); for (const k of stock.values()) if (k.mesh) { k.mesh.geometry.dispose(); k.mesh.dispose(); } for (const m of [mat, brook, fall?.run, fall?.water, fall?.spray]) m?.dispose(); fall?.g.dispose(); fall?.pool.dispose(); scene.remove(group, greens); },
  };
}
