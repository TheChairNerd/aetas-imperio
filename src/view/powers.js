// What the buildings of the Space Age can do for themselves. The free market takes off, the social democrats mend, the communists go underground.
// Only the look of it: where a building stands and whether it may move is up to whoever asks. t = a thing of the plan { x, y, w, d, mesh, state … }.
import * as THREE from 'three/webgpu';
import { attribute, uniform, uv, positionLocal, vec3, float, mix, smoothstep, sin, step } from 'three/tsl';
import { order } from './mason.js';
import { powerOf } from '../blocks/index.js';
import { INSET } from '../blocks/bunker.js';
const { min, max, abs, hypot, sign, PI, cos, random } = Math, clamp = (v) => min(1, max(0, v)), ease = (v) => { v = clamp(v); return v * v * (3 - 2 * v); }, toward = (v, to, by) => (v < to ? min(to, v + by) : max(to, v - by));
/** A spring that does not swing: [where, how fast]. */
const glide = (v, s, to, time, dt, most = 1e9) => { const w = 2 / time, x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), far = max(-most * time, min(most * time, v - to)), aim = v - far, q = (s + w * far) * dt; return [aim + (far + q) * e, (s - w * q) * e]; };
/** The parts a building of this power is made of. */
/** Everything that has to be built before a building that flies or hides can stand somewhere, or null for all others. */
export const partsOf = (q, hurt, seed) => { const p = PARTS[powerOf(q)]; return p ? [...p.map((n) => ({ ...q, part: n })), ...(hurt ? [{ ...q, part: p[0], broken: true, seed }] : [])] : null; };
const PARTS = { fly: ['ship', 'legs', 'ramp', 'pad'], hide: ['up', 'rim', 'pit', 'leafa', 'leafb'] };
export const HOVER = 2.3, CRUISE = 5.2;

export function createPowers(view, C, ui = () => {}) {
  const { blocks, fx, land } = view, { shade, U } = C, time = () => U.time.value, high = (t) => t.level ?? max(0, land.heightAt(t.x, t.y));
  const power = (q) => powerOf(q), part = (q, name) => ({ ...q, part: name });
  const needs = partsOf;

  // ── fire under the engines ──
  const cone = new THREE.CylinderGeometry(1, 0.35, 1, 14, 6, true).translate(0, -0.5, 0), thrust = uniform(0).onObjectUpdate(({ object }) => object.userData.thrust ?? 0), fire = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  { const v = uv().y.oneMinus(), t = U.time, flick = sin(t.mul(47).add(positionLocal.x.mul(9))).mul(0.10).add(sin(t.mul(31).add(positionLocal.z.mul(7))).mul(0.10)).add(1); fire.colorNode = shade(mix(vec3(2.6, 2.1, 1.5), vec3(1.5, 0.55, 0.12), smoothstep(0.0, 0.5, v))); fire.opacityNode = smoothstep(1.0, 0.0, v).pow(1.5).mul(flick).mul(thrust).mul(0.75); }
  const M = new THREE.Matrix4(), P = new THREE.Vector3(), R = new THREE.Quaternion(), Z = new THREE.Vector3();
  function burners(jets) { const m = new THREE.InstancedMesh(cone, fire, max(1, jets.length)); jets.forEach(([x, y, z, r], i) => m.setMatrixAt(i, M.compose(P.set(x, y + 0.05, z), R.identity(), Z.set(r * 0.8, r * 5.2, r * 0.8)))); m.count = jets.length; m.frustumCulled = false; m.renderOrder = 6; m.userData = { thrust: 0, jets: true }; m.visible = false; return m; }

  // ── putting the parts together ──
  /** hurt = 0–1 how badly, since = seconds since it fell or -1. */
  function stand(t, q, hurt = 0, since = -1, seed = 1) {
    const kind = power(q), names = PARTS[kind], E = names.map((n) => order(part(q, n))), root = new THREE.Group(), body = new THREE.Group(), main = hurt ? blocks.ruined(E[0], order({ ...part(q, names[0]), broken: true, seed }), part(q, names[0]), hurt, since) : blocks.stand(E[0], part(q, names[0])), g = {}, back = [...main.userData.back]; names.slice(1).forEach((n, i) => { g[n] = blocks.stand(E[i + 1], part(q, n)); back.push(...g[n].userData.back); });
    body.add(main); root.add(body); const rig = { kind, body, main, ...g };
    if (kind === 'fly') { for (const n of ['legs', 'ramp']) { g[n].traverse((m) => { if (m.isMesh) Object.assign(m.userData, { lo: E[0].lo, size: E[0].size, air: E[0].air }); }); body.add(g[n]); } rig.fire = burners(E[0].jets || []); body.add(rig.fire); root.add(g.pad); rig.gear = E[0].gear; }
    else { const w = t.w / 2 - INSET, d = t.d / 2 - INSET; root.add(g.rim, g.pit); g.pit.visible = false; for (const [n, s] of [['leafa', -1], ['leafb', 1]]) { const m = g[n]; m.rotation.y = s > 0 ? PI : 0; m.visible = false; m.traverse((o) => { if (o.isMesh) { o.userData.clip = rig.clip ||= new THREE.Vector4(t.x, t.y, w, d); if (blocks.flat && !o.material.transparent) o.material = blocks.coat('door'); } }); root.add(m); } rig.deep = E[0].tall + 0.4; }
    root.userData = { ...main.userData, back, rig }; return root;
  }
  /** The ground under it, once the whole stands in its place. */
  function yard(t, root, paved) {
    const { rig, q } = root.userData, y = root.position.y, x0 = root.position.x, z0 = root.position.z; for (const o of rig.yards || []) { root.remove(o); o.geometry.dispose(); } rig.yards = [];
    const add = (e, on) => { const m = blocks.yardOf(e, q, x0, z0, y, land.heightAt, on); root.add(m); land.stale(x0 - t.w, z0 - t.d, t.w * 2); rig.yards.push(m); return m; }; if (rig.kind === 'fly') { add(rig.pad.userData.e, paved); rig.shadow = add(root.userData.e, 0); } else { const m = add(root.userData.e, paved); m.userData.hole = new THREE.Vector2(t.w / 2 - INSET, t.d / 2 - INSET); land.pit(x0, z0, t.w / 2 - INSET, t.d / 2 - INSET); }
  }
  /** Before it goes: closes the ground again. */
  const gone = (t) => { if (t.mesh?.userData.rig?.kind === 'hide') land.pit(t.mesh.position.x, t.mesh.position.z, t.w / 2 - INSET, t.d / 2 - INSET, false); };

  // ── flying ──
  const size = (t) => max(t.w, t.d), blow = (t, x, z, k) => { const y = land.heightAt(x, z), r = size(t) * 0.42; for (let i = 0; i < 2; i++) { const a = random() * PI * 2, v = 1.6 + random() * 1.6; fx.puff(x + cos(a) * r * 0.7, y + 0.1, z + Math.sin(a) * r * 0.7, { kind: 3, vx: cos(a) * v * r, vz: Math.sin(a) * v * r, vy: 0.12 + random() * 0.25, life: 1.3 + random(), s0: r * 0.35, s1: r * 1.1, c: [0.70, 0.64, 0.55], thick: 0.62 * k }); } };
  /** Leaves the ground. later = seconds until it does. */
  function rise(t, later = 0) { if (t.air) { t.air.up = true; return; } t.air = { up: true, wait: later, h: 0, v: 0, x: t.x, y: t.y, vx: 0, vy: 0, fold: 0, ramp: 0, on: 0, pad: 1, puff: 0, dip: 0, lx: 0, ly: 0 }; }
  /** Comes down where t.x, t.y is now. */
  function sink(t, later = 0) { if (t.air) { t.air.up = false; t.air.wait = later; } }
  /** Puts it where it would be after a while: 'up' in the air, or 'down' behind its doors. For somebody who comes to look when it is already there. */
  function jump(t, how) { if (how === 'up') t.air = { up: true, wait: 0, h: HOVER, v: 0, x: t.x, y: t.y, vx: 0, vy: 0, fold: 1, ramp: 1, on: 1, pad: 0, puff: 0, dip: 0, lx: 0, ly: 0 }; else t.hole = { s: 1, l: 1, k: 1, down: true, wait: 0, warn: 0 }; }
  /** t.roam: it is on its way and has no place on the ground; t.cruise: high up, because it is going far. In the plan neither is ever set. */
  function fly(t, dt, done) {
    const a = t.air, root = t.mesh, rig = root?.userData.rig; if (!rig) return; if (a.wait > 0) { a.wait -= dt; if (a.h <= 0) return; }
    const far = hypot(t.x - a.x, t.y - a.y), home = !t.roam && hypot(t.x - root.position.x, t.y - root.position.z) < 0.01, down = !a.up && a.wait <= 0;
    // the pad packs up when the ship is off to another place, and unpacks there
    if (!home && a.h > 1.2) { a.pad = toward(a.pad, 0, dt * 2.2); if (a.pad <= 0 && !t.roam && !a.crash) { a.h = max(0, a.h + root.position.y - high(t)); root.position.set(t.x, high(t), t.y); yard(t, root, 1); fit(t); } } else if (home) a.pad = toward(a.pad, far < 6 || !down ? 1 : 0, dt * 1.6);
    if (a.crash) { a.v -= 9 * dt; a.h += a.v * dt; if (a.h <= 0) { a.h = 0; settle(t); t.air = null; a.crash(); return; } settle(t); return; }
    const lift = a.up || a.h > 0; a.ramp = toward(a.ramp, lift ? 1 : 0, dt * 1.7); a.on = toward(a.on, lift && (a.ramp > 0.55 || a.h > 0) ? 1 : 0, dt * 2.6);
    let goal = a.up ? HOVER : a.fold > 0.15 || far > 0.5 ? HOVER : -0.3; if (t.cruise ?? far > 1.4) goal = t.cruise > 1 ? t.cruise : CRUISE; if (t.roam && goal) goal += max(0, land.heightAt(a.x, a.y)) - root.position.y; if (a.up && (a.ramp < 0.9 || a.on < 0.9)) goal = 0; [a.h, a.v] = glide(a.h, a.v, goal, goal < 0 ? 0.95 : 1.15, dt, 3.6); a.h = max(0, a.h);
    if (a.h > min(HOVER * 0.8, goal * 0.7) || far < 0.02) { const s = glide(a.x, a.vx, t.x, 0.95, dt, 6.5), u = glide(a.y, a.vy, t.y, 0.95, dt, 6.5); a.lx += ((s[1] - a.vx) / dt * 0.012 - a.lx) * min(1, dt * 4); a.ly += ((u[1] - a.vy) / dt * 0.012 - a.ly) * min(1, dt * 4); [a.x, a.vx] = s; [a.y, a.vy] = u; }
    a.fold = toward(a.fold, a.h > 0.75 && (a.up || far > 2.2) ? 1 : 0, dt * 1.25); a.dip *= 1 - min(1, dt * 7);
    a.puff += dt; if (a.on > 0.4 && a.h < 1.5 && a.puff > 0.07) { a.puff = 0; blow(t, a.x, a.y, 1 - a.h / 1.7); }
    if (!a.up && a.h <= 0 && far < 0.03) { a.x = t.x; a.y = t.y; a.vx = a.vy = a.lx = a.ly = 0; if (!a.landed) { a.landed = true; a.dip = 0.075; for (let i = 0; i < 6; i++) blow(t, a.x, a.y, 1); ui('set'); done?.('landed', t); } a.v = 0; if (a.ramp <= 0 && a.on <= 0 && a.pad >= 1) { t.air = null; settle(t); done?.('ready', t); return; } } else if (a.h > 0.3) a.landed = false;
    settle(t);
  }
  /** Puts every part where it belongs at this moment. */
  function settle(t) {
    const root = t.mesh, rig = root?.userData.rig; if (!rig) return;
    if (rig.kind === 'fly') {
      const a = t.air, { body, legs, ramp, pad, fire, main, gear, shadow } = rig; if (!a) { root.userData.data.aloft = 0; body.position.set(0, 0, 0); body.rotation.set(0, 0, 0); main.position.y = 0; legs.position.y = 0; ramp.position.set(0, 0, 0); legs.visible = ramp.visible = pad.visible = true; pad.scale.y = 1; fire.visible = false; if (shadow) { shadow.visible = true; shadow.userData.raised = 1; } return; }
      root.userData.data.aloft = a.h; const bob = min(1, a.h * 0.7) * (sin2(time() * 1.25 + t.x) * 0.055 + sin2(time() * 0.71 + t.y) * 0.035); body.position.set(a.x - root.position.x, a.h + bob, a.y - root.position.z); body.rotation.set(a.ly, 0, -a.lx); main.position.y = -a.dip; const f = ease(a.fold), r = ease(a.ramp); legs.position.y = f * (gear.G + 0.06); legs.visible = f < 0.985; ramp.position.set(0, gear.G * r, -gear.slope * r); ramp.visible = r < 0.985;
      pad.visible = a.pad > 0.01; pad.scale.y = max(0.001, ease(a.pad)); fire.visible = a.on > 0.01; fire.userData.thrust = a.on * (0.75 + 0.45 * clamp(abs(a.v))); const s = hypot(a.x - root.position.x, a.y - root.position.z) > 0.3 ? 0 : clamp(1 - a.h / 1.6); shadow.visible = s > 0.01; shadow.userData.raised = s * 1.25 - 0.25;
    } else {
      const h = t.hole, { body, pit, leafa, leafb, deep } = rig, s = h ? ease(h.s) : 0, l = h ? ease(h.l) : 0, k = h ? ease(h.k) : 0, W = t.w / 2 - INSET; body.position.y = -s * deep; body.visible = l < 1; pit.visible = s > 0 && l < 1; for (const [m, e] of [[leafa, -1], [leafb, 1]]) { m.visible = l > 0.001; m.position.set(e * (W / 2 + (1 - l) * W), -0.15 + k * 0.205, 0); }
    }
  }
  const sin2 = Math.sin, fit = (t) => { const c = t.mesh.userData.rig?.clip; if (c) { c.x = t.x; c.y = t.y; } };

  // ── going underground ──
  const hide = (t, down = true, later = 0) => { if (!t.hole) { if (!down) return; t.hole = { s: 0, l: 0, k: 0 }; } t.hole.down = down; t.hole.wait = later; t.hole.warn = 0.45; };
  function dig(t, dt, done) {
    const h = t.hole, rig = t.mesh?.userData.rig; if (!rig) return; if (h.wait > 0) { h.wait -= dt; return; } if (h.warn > 0 && (h.down ? h.s === 0 : h.k === 1)) { if (h.warn === 0.45) ui('alarm'); h.warn -= dt; return; }
    const pace = dt / (0.85 + rig.deep * 0.33); if (h.down) { h.s = toward(h.s, 1, pace); if (h.s >= 0.97) h.l = toward(h.l, 1, dt / 1.0); if (h.l >= 1 && h.k < 1) { h.k = toward(h.k, 1, dt / 0.28); if (h.k >= 1) { seam(t); ui('crash'); done?.('shut', t); } } } else { h.k = toward(h.k, 0, dt / 0.25); if (h.k <= 0) h.l = toward(h.l, 0, dt / 0.9); if (h.l <= 0.12) h.s = toward(h.s, 0, pace); if (h.s <= 0 && h.l <= 0) { t.hole = null; settle(t); fx.dust(t.x, t.y, 2); ui('set'); done?.('open', t); return; } } settle(t);
  }
  /** Dust out of the joint where the doors meet. */
  const seam = (t) => { const y = land.heightAt(t.x, t.y); for (let i = 0; i < 4 + t.d * 3; i++) fx.puff(t.x + (random() - 0.5) * 0.2, y + 0.12, t.y + (random() - 0.5) * t.d * 0.85, { kind: 3, vx: (random() - 0.5) * 2.4, vz: (random() - 0.5) * 0.6, vy: 0.3 + random() * 0.4, life: 1.1 + random() * 0.8, s0: 0.12, s1: 0.75, c: [0.62, 0.57, 0.50], thick: 0.6 }); };
  const hidden = (t) => !!t.hole && t.hole.l > 0.6 && t.hole.down;
  /** A hit on closed doors: noise, smoke, and nothing else. */
  function knock(t, k = 1) { const y = land.heightAt(t.x, t.y) + 0.1; for (let i = 0; i < 10 * k; i++) { const a = random() * PI * 2, v = 0.6 + random() * 2; fx.puff(t.x + cos(a) * 0.2, y, t.y + sin2(a) * 0.2, { kind: 1, vx: cos(a) * v, vz: sin2(a) * v, vy: 1.2 + random() * 1.6, life: 0.5 + random() * 0.6, s0: 0.05, s1: 0.015 }); } for (let i = 0; i < 5 * k; i++) fx.puff(t.x + (random() - 0.5) * t.w * 0.4, y, t.y + (random() - 0.5) * t.d * 0.4, { vy: 0.6 + random() * 0.6, life: 2 + random() * 1.5, s0: 0.25, s1: 1.2 + k * 0.4, c: [0.24, 0.22, 0.20], thick: 0.75 }); ui('crash'); }

  // ── mending ──
  const HELPERS = 48, beams = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 6, 1, true).rotateX(PI / 2), new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), HELPERS); beams.material.colorNode = shade(vec3(0.35, 1.5, 0.55)); beams.material.opacityNode = sin(U.time.mul(38)).mul(0.2).add(0.7); beams.frustumCulled = false; beams.renderOrder = 6; beams.count = 0; view.scene.add(beams); const aim = new THREE.Object3D(), to = new THREE.Vector3();
  /** Starts to put back what came off. share = how much is missing. */
  function mend(t, share, team) { if (!share) { if (t.mend) away(t); return; } if (t.mend) { t.mend.share = max(share, t.mend.share); t.mend.wait = 1.6; return; } t.mend = { share, wait: 1.6, from: share, team, crew: [], spark: 0 }; }
  function away(t) { for (const m of t.mend?.crew || []) { view.scene.remove(m); blocks.drop(m); } t.mend = null; }
  let count = 0; function repair(t, dt, done) {
    const m = t.mend, root = t.mesh; if (!root || (!root.userData.set && !m.led)) return; m.wait -= dt; /* led: how much is missing is told from outside */ const e = order({ key: 'x.mender', a: 8, l: 'ws', team: m.team }), n = min(4, 1 + round2(size(t) * 0.8)); if (!m.crew.length && e.ready) for (let i = 0; i < n; i++) { const g = blocks.stand(e, e.q); g.position.set(t.x + (i - 1.5) * 1.5, 6 + i * 0.6, t.y - 3); g.userData.i = i; m.crew.push(g); view.scene.add(g); }
    const tall = root.userData.high || 2, base = root.position.y; if (m.wait < 0) { root.userData.data.mend = 1; if (!m.led) { m.share = max(0, m.share - dt * 0.075); root.userData.set(m.share, -1); } } m.spark += dt;
    for (const g of m.crew) { const i = g.userData.i, s = time() * (0.42 + i * 0.05) + i * PI * 2 / n + t.x, r = 0.62, y = base + tall * (0.35 + 0.55 * (0.5 + 0.5 * sin2(time() * 0.53 + i * 2.1))) + 0.35, x = t.x + cos(s) * (t.w * r + 0.25), z = t.y + sin2(s) * (t.d * r + 0.25); g.position.lerp(to.set(x, y, z), min(1, dt * 1.9)); g.lookAt(t.x, g.position.y, t.y); g.rotation.x = 0; g.rotation.z = 0;
      if (m.wait < 0 && count < HELPERS) { const px = t.x + cos(s + 0.5 * sin2(time() * 2.3 + i)) * t.w * 0.3, pz = t.y + sin2(s + 0.5 * sin2(time() * 2.3 + i)) * t.d * 0.3, py = base + (g.position.y - base) * 0.72; aim.position.set((g.position.x + px) / 2, (g.position.y - 0.13 + py) / 2, (g.position.z + pz) / 2); aim.lookAt(px, py, pz); aim.scale.set(0.014, 0.014, hypot(g.position.x - px, g.position.y - 0.13 - py, g.position.z - pz)); aim.updateMatrix(); beams.setMatrixAt(count++, aim.matrix); if (m.spark > 0.1) fx.puff(px, py, pz, { kind: 2, vx: (random() - 0.5) * 1.8, vz: (random() - 0.5) * 1.8, vy: 0.8 + random(), life: 0.4 + random() * 0.4, s0: 0.05, s1: 0.02, c: [0.9, 2.6, 1.1] }); } }
    if (m.spark > 0.1) m.spark = 0; if (m.share <= 0) { away(t); done?.('whole', t); }
  }
  const round2 = Math.round;

  return {
    power, needs, jump, stand, yard, gone, settle, rise, sink, hide, hidden, knock, mend, away, beams,
    /** Brings a flying building down for good; then(…) is called when it hits the ground. */
    crash(t, then) { if (t.air) { t.air.crash = then; t.air.v = min(t.air.v, -0.5); } },
    /** Once a picture. done(what, t): 'landed', 'ready', 'shut', 'open', 'whole'. */
    step(all, dt, done) { if (dt <= 0) return; count = 0; for (const t of all) { if (!t.mesh) continue; if (t.air) fly(t, dt, done); else if (t.hole) dig(t, dt, done); else if (t.mend) repair(t, dt, done); } beams.count = count; if (count) beams.instanceMatrix.needsUpdate = true; },
    stop() { view.scene.remove(beams); beams.geometry.dispose(); beams.material.dispose(); cone.dispose(); fire.dispose(); },
  };
}
