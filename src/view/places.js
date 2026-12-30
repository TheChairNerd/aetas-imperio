// The places a match is about, as they stand on the land: the great fire of the Long Fire, and the fires, flags and rings of game types that players have made.
import * as THREE from 'three/webgpu';
import { positionLocal, positionWorld, uv, vec3, sin, mix, step, float } from 'three/tsl';
import { sheaf, boulder, rockMaterial } from './green.js';
import { TEAM } from './shared.js';

/** A great fire in a ring of stones, and what burns in it. */
export function firepit(C, Q) {
  const g = new THREE.Group(), ring = sheaf(), log = new THREE.MeshStandardMaterial({ color: '#4a3020', roughness: 0.9 });
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832 + (i * 5 % 3) * 0.04, r = 1.22 + (i * 7 % 4) * 0.03; ring.solid(boulder(0.25 + (i * 7 % 5) * 0.022, 50 + i, 1, 0.95).rotateY(i * 2.1).translate(Math.cos(a) * r, 0.09, Math.sin(a) * r), ['#a8a196', '#b9b2a5', '#9d968a'][i % 3], { low: 0.45 }); if (i % 2) ring.solid(boulder(0.11, 70 + i, 1, 0.8).translate(Math.cos(a + 0.2) * (r + 0.27), 0.02, Math.sin(a + 0.2) * (r + 0.27)), '#a39c90', { low: 0.5 }); } g.add(new THREE.Mesh(ring.done(), rockMaterial(C, Q)));
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.2832, l = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.1, 1.5, 6), log); l.position.set(Math.cos(a) * 0.4, 0.5, Math.sin(a) * 0.4); l.rotation.set(Math.sin(a) * -0.62, 0, Math.cos(a) * 0.62); g.add(l); }
  g.traverse((m) => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; } }); return g;
}
export const FLAMES = [[0, 0.25, 0, 4.2], [0.35, 0.1, 0.25, 2.6], [-0.35, 0.1, 0.2, 2.8], [0.1, 0.1, -0.4, 2.4]];

/** Rings on the land, each { x, y, r }: they lie on it like a ribbon, over every hump. All of them together are one thing to draw. */
export function createRings(scene, land, N, rings) {
  const ARC = 72, V = (ARC + 1) * 2, at = new Float32Array(rings.length * V * 3), tint = new Float32Array(rings.length * V * 3), order = [], was = [], on = (v) => Math.max(0.1, Math.min(N - 0.1, v)); for (let b = 0; b < rings.length; b++) for (let i = 0; i < ARC; i++) { const o = b * V + i * 2; order.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); }
  const ribbon = new THREE.BufferGeometry(), paint = new THREE.BufferAttribute(tint, 3), lies = new THREE.BufferAttribute(at, 3); paint.setUsage(THREE.DynamicDrawUsage); ribbon.setAttribute('position', lies); ribbon.setAttribute('color', paint); ribbon.setIndex(order);
  function lay() { rings.forEach((s, b) => { for (let i = 0; i <= ARC; i++) { const a = i / ARC * 6.283185, c = Math.cos(a), d = Math.sin(a), x = s.x + c * s.r, y = s.y + d * s.r, h = Math.max(-0.06, land.heightAt(on(x), on(y))) + 0.07; for (const [k, w] of [[0, -0.065], [1, 0.065]]) { const o = (b * V + i * 2 + k) * 3; at[o] = x + c * w; at[o + 1] = h; at[o + 2] = y + d * w; } } }); lies.needsUpdate = true; }
  const m = new THREE.Mesh(ribbon, new THREE.MeshBasicNodeMaterial({ vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); m.frustumCulled = false; m.renderOrder = 2; lay(); scene.add(m);
  return { lay, colour(b, r, g, l) { const k = r.toFixed(2) + g.toFixed(2) + l.toFixed(2); if (was[b] === k) return; was[b] = k; for (let i = b * V * 3; i < (b + 1) * V * 3; i += 3) { tint[i] = r; tint[i + 1] = g; tint[i + 2] = l; } paint.needsUpdate = true; } };
}

const TALL = 3.5, LINEN = new THREE.Color('#d9ceb4');
/** hue(team): the colour of a side, or null. Answers with draw(dt): the flags climb and fall, and every place has its ring. */
export function createPlaces({ scene, S, C, Q, land, fx, hue }) {
  const doc = S.rule?.own; if (!doc?.places?.length) return null; const spots = [], flags = [];
  doc.places.forEach((p, i) => (S.rule.spots[i] || []).forEach(([x, y], j) => { if (p.look === 'none') return; if (p.look !== 'ring') land.tread(Math.floor(x) - 2, Math.floor(y) - 2, 4, 1); const s = { i, j, x, y, z: land.heightAt(x, y), r: p.r || 5, look: p.look, up: 0, c: LINEN.clone() }; spots.push(s); if (p.look === 'flag') flags.push(s); if (p.look === 'fire') { const g = firepit(C, Q); g.position.set(x, s.z, y); scene.add(g); s.body = g; fx.fires.set(-10 - spots.length, s.fire = { x, y: s.z, z: y, smoke: [], fire: FLAMES, size: 2, tall: 1, burn: 0 }); } }));
  const rings = createRings(scene, land, S.N, spots);
  // All flags together are three things to draw: the stones they stand in, the poles, and the cloths.
  let cloths = null; const M = new THREE.Matrix4(); if (flags.length) {
    const heap = sheaf(); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.2832 + (i * 5 % 3) * 0.1, r = 0.34 + (i * 7 % 4) * 0.05; heap.solid(boulder(0.2 + (i * 7 % 5) * 0.03, 90 + i, 1, 0.9).rotateY(i * 2.1).translate(Math.cos(a) * r, 0.05, Math.sin(a) * r), ['#a8a196', '#b9b2a5', '#8f887c'][i % 3], { low: 0.45 }); } heap.solid(boulder(0.3, 120, 1, 0.8).translate(0, 0.16, 0), '#9d968a', { low: 0.5 });
    const pole = new THREE.CylinderGeometry(0.035, 0.055, TALL, 7).translate(0, TALL / 2, 0), ball = new THREE.SphereGeometry(0.085, 10, 8).translate(0, TALL + 0.04, 0), wood = new THREE.MeshStandardNodeMaterial({ roughness: 0.75 }), brass = new THREE.MeshStandardNodeMaterial({ roughness: 0.35, metalness: 0.4 }); wood.colorNode = C.shade(vec3(0.13, 0.075, 0.035)); brass.colorNode = C.shade(vec3(0.62, 0.40, 0.09));
    const many = (geo, mat) => { const m = new THREE.InstancedMesh(geo, mat, flags.length); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; flags.forEach((s, i) => m.setMatrixAt(i, M.makeTranslation(s.x, s.z, s.y))); scene.add(m); return m; }; many(heap.done(), rockMaterial(C, Q)); many(pole, wood); many(ball, brass);
    // The cloth: fast at the pole, free at the other end; a light hem, so that dark colours are seen before dark woods too.
    const cloth = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, roughness: 0.9 }), t = C.U.time, u = uv(), free = u.x.mul(u.x.mul(0.5).add(0.5)), wave = sin(u.x.mul(7.5).sub(t.mul(5.2)).add(positionWorld.x.mul(0.7))), hem = step(0.07, u.y).mul(step(u.y, 0.93)).mul(step(u.x, 0.955));
    cloth.positionNode = positionLocal.add(vec3(0, wave.mul(0.045).mul(free).sub(free.mul(0.10)), wave.mul(0.15).mul(free))); cloth.colorNode = mix(vec3(0.72, 0.66, 0.52), vec3(1), hem).mul(float(0.9).add(wave.mul(free).mul(0.16)));
    cloths = many(new THREE.PlaneGeometry(1.5, 0.86, 12, 2).translate(0.78, 0, 0), cloth); cloths.receiveShadow = false; flags.forEach((s, i) => cloths.setColorAt(i, s.c));
  }
  const want = new THREE.Color();
  return {
    spots,
    draw(dt) {
      for (const [b, s] of spots.entries()) {
        const held = S.own.held[s.i]?.[s.j] ?? -1, c = held >= 0 ? hue(held) : null; s.held = held; const busy = held === -2, beat = busy ? 0.6 + 0.4 * Math.sin(performance.now() * 0.009) : 1; if (c) rings.colour(b, c.r * 1.5 + 0.03, c.g * 1.5 + 0.03, c.b * 1.5 + 0.03); else if (busy) rings.colour(b, 0.95 * beat, 0.10 * beat, 0.04 * beat); else rings.colour(b, 0.62, 0.50, 0.30);
        if (s.look === 'flag') { const to = held >= 0 ? 1 : busy ? Math.max(0.42, s.up - 0.2) : 0.42; s.up += Math.max(-dt * 0.55, Math.min(dt * 0.55, to - s.up)); want.copy(c || LINEN); s.c.lerp(want, Math.min(1, dt * 2.4)); }
      }
      if (cloths) { flags.forEach((s, i) => { cloths.setMatrixAt(i, M.makeTranslation(s.x, s.z + 0.55 + s.up * (TALL - 1.05), s.y)); cloths.setColorAt(i, s.c); }); cloths.instanceMatrix.needsUpdate = true; cloths.instanceColor.needsUpdate = true; }
    },
    /** The land has changed its shape (a railway, an explosion): they go along. */
    resettle() { for (const s of spots) { s.z = land.heightAt(s.x, s.y); if (s.body) s.body.position.y = s.fire.y = s.z; } rings.lay(); },
    end() { for (const [k] of [...fx.fires]) if (k <= -10) fx.fires.delete(k); },
  };
}
export const sideHue = (S, me, hue) => (team) => { const p = S.players[me]?.team === team ? S.players[me] : S.players.find((q) => q.team === team); return p ? hue[p.id] || TEAM[p.id % 16] : null; };
