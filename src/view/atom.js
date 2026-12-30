// Missiles, as everybody sees them: the red circle that closes, the missile that goes up in one place and comes down in another,
// the flash, the cloud, and what it leaves on the ground. Reads the simulation, never writes to it.
import * as THREE from 'three/webgpu';
import { attribute, uniform, positionWorld, vec3, float, mix, smoothstep, step, sin, fract, abs, max } from 'three/tsl';
import { TPS } from '../sim/data.js';
import { NUKES, SIX } from '../sim/state.js';
import { TEAM } from '../blocks/teams.js';
import { order } from './mason.js';
const { PI, random: rnd, min, cos } = Math, clamp = (v) => min(1, Math.max(0, v)), BURNT = 110, BRIGHT = 9;

export function createAtom({ scene, stage, S, C, Q, land, blocks, fx, eye, seen, friend = () => true }) {
  const { U, n, shade, veil } = C, k = uniform(1).onObjectUpdate(({ object }) => object.userData.k ?? 1), at = attribute('aAt', 'vec2'), d = at.x, turn = at.y, t = U.time, one = (v) => float(1).sub(v), show = smoothstep(0.45, 0.95, veil()), p = positionWorld.xz;
  const cover = (offset) => new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: offset, polygonOffsetUnits: offset }), M = { aim: cover(-6), ill: cover(-4), burnt: cover(-3) };
  { // the circle: a firm edge, dashes that go round, and a ring that closes until it comes down
    const band = (a, w) => one(smoothstep(w, w * 1.7, abs(d.sub(a)))), edge = band(0.975, 0.013), dash = band(0.915, 0.012).mul(step(0.42, fract(turn.mul(48).add(t.mul(0.5))))), near = band(one(k).mul(0.96), 0.010), beat = sin(t.mul(7)).mul(0.5).add(0.5);
    M.aim.colorNode = mix(vec3(1.5, 0.06, 0.03), vec3(3.2, 0.42, 0.14), max(edge, max(dash, near))); M.aim.opacityNode = max(max(edge, dash.mul(0.8)), max(near.mul(0.9), float(0.10).add(beat.mul(0.10)).add(smoothstep(0.5, 1, d).mul(0.12)))).mul(step(d, 0.995));
    const spot = n(p.mul(0.11).add(t.mul(0.006))).r, fine = n(p.mul(0.47)).a, rag = d.add(spot.sub(0.5).mul(0.7)); M.ill.colorNode = shade(mix(vec3(0.050, 0.056, 0.012), vec3(0.205, 0.235, 0.040), smoothstep(0.3, 0.75, fine.mul(0.6).add(spot.mul(0.5))))); M.ill.opacityNode = one(smoothstep(0.62, 1.0, rag)).mul(smoothstep(0.30, 0.62, fine.mul(0.55).add(spot.mul(0.5))).mul(0.60).add(0.16)).mul(k).mul(show).mul(step(d, 0.995));
    M.burnt.colorNode = shade(mix(vec3(0.010, 0.009, 0.008), vec3(0.060, 0.046, 0.034), fine)); M.burnt.opacityNode = one(smoothstep(0.35, 0.95, d.add(spot.sub(0.5).mul(0.55)).add(fine.sub(0.5).mul(0.25)))).mul(0.88).mul(k).mul(show); }
  /** A round cloth that lies on the land. */
  function cloth(x, y, r, m) {
    const rows = Math.round(8 + r * 2.4), cols = Math.round(48 + r * 6), pos = [], uv = [], ix = []; for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) { const a = i / cols * PI * 2, q = r * j / rows, u = x + cos(a) * q, v = y + Math.sin(a) * q; pos.push(u, Math.max(land.heightAt(u, v), -0.16) + 0.07, v); uv.push(j / rows, i / cols); if (j < rows && i < cols) { const b = j * (cols + 1) + i; ix.push(b, b + cols + 1, b + 1, b + 1, b + cols + 1, b + cols + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('aAt', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeBoundingSphere(); const o = new THREE.Mesh(g, m); o.renderOrder = m === M.aim ? 3 : 2; o.userData = { k: 1 }; scene.add(o); return o;
  }
  /** The map editor has neither. */
  const NONE = [], nukes = () => S.nukes || NONE, poison = () => S.poison || NONE;
  const lift = (o) => { scene.remove(o); o.geometry.dispose(); };

  // ── on its way ──
  const UP = new THREE.Vector3(0, 1, 0), way = new THREE.Vector3(), flying = new Map(), ill = new Map(), burnt = [], flares = []; let now = 0, puffs = 0, flash = 0; const base = stage.renderer.toneMappingExposure;
  function rocket(m) { const q = { key: 'x.nuke', a: 8, l: m.kind, team: TEAM[(S.players[m.p]?.hue ?? Math.max(0, m.p)) % 16] }, e = order(q, true); return { e, q, mesh: null }; }
  function fly(m, f, since, left, dt) {
    if (!f.r.mesh) { if (!f.r.e.ready || f.r.e.wrong) return; f.r.mesh = blocks.stand(f.r.e, f.r.q); f.r.mesh.scale.setScalar(m.small ? 0.55 : 1.15); f.r.mesh.traverse((o) => { o.frustumCulled = false; }); scene.add(f.r.mesh); } const g = f.r.mesh, smoke = puffs > 0.03; if (since < 0) { g.visible = false; return; }
    if (since < 5 && left > 1.8 && !m.sky) { // out of its shaft, slowly at first
      const [x, z] = m.from, h = 0.3 + 0.35 * since + 0.95 * since * since, y = Math.max(0, land.heightAt(x, z)) + h; g.visible = h < 34 && seen(x, z); g.position.set(x, y, z); g.quaternion.identity(); if (!g.visible || !smoke) return; for (let i = 0; i < 2; i++) { fx.puff(x + (rnd() - 0.5) * 0.15, y - 0.15, z + (rnd() - 0.5) * 0.15, { kind: 1, vx: (rnd() - 0.5) * 0.4, vy: -2.4, vz: (rnd() - 0.5) * 0.4, life: 0.22, s0: 0.5, s1: 0.12 }); fx.puff(x, y - 0.6, z, { vx: (rnd() - 0.5) * 0.5, vy: -0.25, vz: (rnd() - 0.5) * 0.5, life: 3.4, s0: 0.35, s1: 1.5, c: [0.92, 0.90, 0.87], thick: 0.8 }); }
      if (h < 5) for (let i = m.small ? 2 : 0; i < 3; i++) { const a = rnd() * PI * 2, v = 1.6 + rnd() * 2.6; fx.puff(x + cos(a) * 0.5, Math.max(0, land.heightAt(x, z)) + 0.2, z + Math.sin(a) * 0.5, { kind: 3, vx: cos(a) * v, vz: Math.sin(a) * v, vy: 0.2 + rnd() * 0.4, life: 2.6 + rnd(), s0: 0.7, s1: 2.1, c: [0.86, 0.83, 0.78], thick: 0.9 }); }
    } else if (left < 1.5 && left > 0) { // and down again
      const v = 26, x = m.hx - left * 4.5, z = m.hy - left * 3, y = Math.max(0, land.heightAt(m.hx, m.hy)) + left * v; g.visible = true; g.position.set(x, y + 1.2, z); g.quaternion.setFromUnitVectors(UP, way.set(4.5, -v, 3).normalize()); if (smoke || dt > 0.03) for (let i = 0; i < 5; i++) { const b = left + i * 0.012; fx.puff(m.hx - b * 4.5, y + (b - left) * v + 2.8, m.hy - b * 3, { vx: 0, vy: 0.1, vz: 0, life: 2.2, s0: 0.3, s1: 0.95, c: [0.95, 0.93, 0.90], thick: 0.7 }); }
    } else g.visible = false;
  }
  // ── and there ──
  /** One great light, a wave of dust along the ground, a stem, and a head that rolls out over it. */
  function burst(x, y, r, small = false) {
    const g = Math.max(0, land.heightAt(x, y)), H = min(5.2, r * 0.8), K = (Q.fine ? 1 : 0.5) * (small ? 0.45 : 1), born = U.time.value, near = clamp(1.4 - Math.hypot(x - eye.at.x, y - eye.at.z) / 46) * (small ? 0.42 : 1); flash = Math.max(flash, near); eye.shake(1.1 * near); flares.push({ x, y, r: r * 1.25, until: now + BRIGHT }); burnt.push({ at: now, o: cloth(x, y, r * 0.95, M.burnt) }); const ash = (v) => { const q = 0.55 + rnd() * 0.45; return [0.62 * q * v, 0.50 * q * v, 0.41 * q * v]; };
    const ring = (k, w, o, a = rnd() * PI * 2) => { const v = r * w; fx.puff(x + cos(a) * r * k, o.y, y + Math.sin(a) * r * k, { kind: 3, vx: cos(a) * v, vz: Math.sin(a) * v, thick: 0.95, ...o }); };
    const real = fx.boom('nuke', x, g, y, r * 0.70, { tint: U.snow.value > 0.5 ? [0.70, 0.71, 0.76] : [0.60, 0.50, 0.41], heat: 1.5 });
    for (let i = 0; i < 78 * K; i++) ring(0.15, 1.5 + rnd() * 0.45, { y: g + 0.15 + rnd() * 0.3, vy: 0.1 + rnd() * 0.3, life: real ? 1.1 + rnd() * 0.9 : 1.7 + rnd() * 1.3, s0: r * 0.12, s1: r * (0.24 + rnd() * 0.10), c: ash(real ? 2.1 : 1.5), thick: real ? 0.34 : 0.8, at: born + rnd() * 0.12 }, (i + rnd()) / (78 * K) * PI * 2); // along the ground
    if (real) { fx.blast(x, y, small ? 1.1 : 1.6); return; }   // the cloud itself, as it was simulated; what follows stands in for it until its pictures have come
    for (let i = 0; i < 24 * K; i++) ring(0.02, rnd() * 0.75, { y: g + 0.4, vy: r * (0.2 + rnd() * 0.6), life: 0.9 + rnd() * 0.6, s0: r * 0.24, s1: r * 0.5, c: [8, 3.6 + rnd() * 1.8, 1], thick: 1, at: born + rnd() * 0.08 });        // the ball of fire
    for (let i = 0; i < 60 * K; i++) { const w = rnd() * 2.4, hot = w < 1.2 && i % 2, life = hot ? 1.8 : 4.4 + rnd() * 1.6; fx.puff(x + (rnd() - 0.5) * r * 0.10, g + rnd() * 0.4, y + (rnd() - 0.5) * r * 0.10, { vx: (rnd() - 0.5) * 0.15, vz: (rnd() - 0.5) * 0.15, vy: H * (0.20 + rnd() * 0.05), life, s0: r * 0.13, s1: r * (0.17 + rnd() * 0.06), c: hot ? [4.6, 1.8, 0.45] : ash(0.95), thick: 0.95, at: born + 0.2 + w }); }   // the stem
    for (let i = 0; i < 44 * K; i++) ring(0.05, 0.12 + rnd() * 0.42, { y: g + H * (0.30 + rnd() * 0.08), vy: H * 0.25, life: 3 + rnd() * 1.4, s0: r * 0.16, s1: r * 0.30, c: [6, 2.1 + rnd() * 0.7, 0.4], at: born + 0.35 + rnd() * 0.5 });     // what glows inside
    for (let i = 0; i < 96 * K; i++) { const out = i % 3 !== 0; ring(0.07, out ? 0.62 + rnd() * 0.26 : rnd() * 0.40, { y: g + H * (out ? 0.26 + rnd() * 0.08 : 0.38 + rnd() * 0.08), vy: H * (0.245 + rnd() * 0.02), life: 6 + rnd() * 2.6, s0: r * 0.13, s1: r * (0.25 + rnd() * 0.09), c: ash(out ? 0.72 : 0.92), at: born + (out ? 0.5 : 0.9) + rnd() * 0.55 }); }   // and the head that rolls out over it
    fx.blast(x, y, 3);
  }
  /** Haze over poisoned ground. */
  const haze = (q) => { const a = rnd() * PI * 2, s = Math.sqrt(rnd()) * q.r * 0.85, x = q.x + cos(a) * s, y = q.y + Math.sin(a) * s; if (seen(x, y)) fx.puff(x, Math.max(-0.1, land.heightAt(x, y)) + 0.25, y, { vy: 0.10 + rnd() * 0.12, vx: (rnd() - 0.5) * 0.2, vz: (rnd() - 0.5) * 0.2, life: 3.5 + rnd() * 2, s0: 0.5, s1: 1.8, c: [0.50, 0.56, 0.28], thick: 0.32 }); };

  // ── the count before a launch ──
  const counts = new Map();
  /** Steam from the shaft or from the open lids, a light that blinks quicker and quicker, and the circle for the own side. Everybody sees the place, wherever it is. */
  function counting(e, tick, dt) {
    let q = counts.get(e.id); if (!q) { q = { flare: { x: e.x, y: e.y, r: 5, until: 0 }, o: friend(e.p) ? cloth(e.aim.x, e.aim.y, e.unit ? SIX.area + SIX.r : NUKES[e.armed]?.r || 7, M.aim) : null }; flares.push(q.flare); counts.set(e.id, q); fx.fetch('nuke'); } q.flare.until = now + 0.4; if (!flares.includes(q.flare)) flares.push(q.flare); if (q.o) q.o.userData.k = 0.02;
    const k = clamp((tick - e.aim.at) / (e.aim.end - e.aim.at)), y = Math.max(-0.2, land.heightAt(e.x, e.y)), wide = e.unit ? 1.5 : e.size / 2 + 0.5, pulse = 0.5 + 0.5 * Math.sin(now * (5 + k * 14)); fx.ring(e.x, y + 0.08, e.y, wide * (1 + 0.10 * pulse), [0.95 * (0.35 + pulse), 0.16 * (0.35 + pulse), 0.03]); if (dt <= 0 || !seen(e.x, e.y)) return;
    if (rnd() < dt * (6 + k * 26)) { const a = rnd() * PI * 2, s = rnd() * (e.unit ? 0.5 : 0.9), dx = e.unit ? e.dx * (rnd() - 0.6) * 1.8 : cos(a) * s, dz = e.unit ? e.dy * (rnd() - 0.6) * 1.8 : Math.sin(a) * s; fx.puff(e.x + dx, y + (e.unit ? 0.45 : 0.5), e.y + dz, { vx: (rnd() - 0.5) * 0.5, vy: 0.5 + k * 1.1 + rnd() * 0.4, vz: (rnd() - 0.5) * 0.5, life: 1.5 + rnd() * 1.1, s0: 0.22, s1: 0.8 + k * 0.7, c: [0.93, 0.94, 0.96], thick: 0.45 + k * 0.3 }); }
    if (k > 0.8 && rnd() < dt * 22) fx.puff(e.x + (rnd() - 0.5) * 0.5, y + 0.4, e.y + (rnd() - 0.5) * 0.5, { kind: 1, vy: 0.7, life: 0.35, s0: 0.28, s1: 0.1 });
  }

  let aimed = null;
  return {
    /** The circle a player is about to give the order for, or null. */
    mark(p, r) { if (!p) { if (aimed) lift(aimed.o); aimed = null; return; } if (aimed && Math.hypot(aimed.x - p.x, aimed.y - p.y) < 0.1 && aimed.r === r) return; if (aimed) lift(aimed.o); aimed = { x: p.x, y: p.y, r, o: cloth(p.x, p.y, r, M.aim) }; aimed.o.userData.k = 0.99; },
    /** What everybody may see for a moment, wherever it is: [{ x, y, r, until }]. */
    flares, burst,
    /** Burnt ground, for a while. */ scorch(x, y, r) { if (burnt.length > 40) lift(burnt.shift().o); burnt.push({ at: now, o: cloth(x, y, r, M.burnt) }); },
    /** Once a picture; alpha = how far between two steps. */
    draw(dt, alpha) {
      const tick = S.tick - 1 + alpha; now = tick / TPS; puffs = puffs > 0.03 ? 0 : puffs + dt;
      for (const e of S.ents || NONE) if (e.aim && e.hp > 0) counting(e, tick, dt); for (const [id, q] of counts) { const e = S.byId?.get(id); if (!e?.aim || e.hp <= 0) { if (q.o) lift(q.o); counts.delete(id); } }
      for (const m of nukes()) { let f = flying.get(m.id); if (!f) fx.fetch('nuke'), flying.set(m.id, f = { r: rocket(m), o: cloth(m.x, m.y, m.r, M.aim) }); f.o.userData.k = clamp((tick - m.at) / (m.end - m.at)); fly(m, f, (tick - m.at) / TPS, (m.end - tick) / TPS, dt); }
      for (const [id, f] of flying) if (!nukes().some((m) => m.id === id)) { lift(f.o); if (f.r.mesh) { scene.remove(f.r.mesh); blocks.drop(f.r.mesh); } flying.delete(id); }
      for (const q of poison()) { let o = ill.get(q); if (!o) ill.set(q, o = cloth(q.x, q.y, q.r, M.ill)); o.userData.k = clamp((q.until - tick) / TPS / 6); if (dt > 0 && rnd() < dt * q.r * 1.3) haze(q); } for (const [q, o] of ill) if (!poison().includes(q)) { lift(o); ill.delete(q); }
      for (let i = burnt.length - 1; i >= 0; i--) { const b = burnt[i], a = now - b.at; b.o.userData.k = clamp(a * 2) * clamp((BURNT - a) / 25); if (a > BURNT || a < -1) { lift(b.o); burnt.splice(i, 1); } } for (let i = flares.length - 1; i >= 0; i--) if (now > flares[i].until || now < flares[i].until - BRIGHT - 1) flares.splice(i, 1);
      if (flash > 0) { flash = Math.max(0, flash - dt * (0.35 + flash * 1.6)); stage.renderer.toneMappingExposure = base * (1 + 2.6 * flash * flash); }
    },
    dispose() { stage.renderer.toneMappingExposure = base; for (const f of flying.values()) if (f.r.mesh) blocks.drop(f.r.mesh); flying.clear(); },
  };
}
