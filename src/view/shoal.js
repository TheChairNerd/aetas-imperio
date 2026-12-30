// Shoals of fish, made to be seen from the height the game is played at: solid fish of four kinds that circle just under the
// surface with their backs out of it, one that leaps now and then, rings where it left and fell back, and a lighter patch of
// water round them. Everything moves on the graphics card; the list is only written again when other shoals come into view.
import * as THREE from 'three/webgpu';
import { attribute, positionLocal, positionWorld, normalLocal, transformNormalToView, varying, uniform, vec2, vec3, float, mix, smoothstep, step, abs, max, min, sin, cos, fract, floor, length } from 'three/tsl';
import { plainly, tone } from './plain.js';

/** Back, flank, belly, fins, and how the dark marks lie: 0 none, 1 slanting stripes, 2 broad bars, 3 spots. Lighter than life, so that they show on dark water. */
const KINDS = [
  { back: [0.40, 0.070, 0.035], flank: [0.72, 0.17, 0.085], belly: [0.80, 0.56, 0.44], fin: [0.42, 0.075, 0.045], marks: 3 },
  { back: [0.075, 0.20, 0.36], flank: [0.46, 0.60, 0.70], belly: [0.80, 0.84, 0.86], fin: [0.14, 0.26, 0.36], marks: 1 },
  { back: [0.060, 0.28, 0.15], flank: [0.62, 0.40, 0.045], belly: [0.80, 0.70, 0.36], fin: [0.60, 0.32, 0.035], marks: 0 },
  { back: [0.22, 0.25, 0.050], flank: [0.50, 0.44, 0.12], belly: [0.78, 0.72, 0.50], fin: [0.66, 0.15, 0.030], marks: 2 },
];
const WATER = -0.2, any = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };

/** One fish, a tile long, its nose towards +z. body: how far from nose (0) to tail (1), how high (-1 belly, 1 back), 1 = a fin, and which side. */
function shape(fine) {
  const Z = [0.50, 0.455, 0.37, 0.24, 0.08, -0.08, -0.22, -0.32, -0.37], H = [0.008, 0.050, 0.098, 0.142, 0.155, 0.128, 0.078, 0.042, 0.036], W = [0.008, 0.040, 0.068, 0.090, 0.092, 0.070, 0.038, 0.016, 0.010], n = fine ? 10 : 6, pos = [], nor = [], body = [], ix = [];
  Z.forEach((z, i) => { for (let k = 0; k <= n; k++) { const a = k / n * Math.PI * 2, x = Math.sin(a) * W[i], y = Math.cos(a) * H[i], l = Math.hypot(Math.sin(a) / W[i], Math.cos(a) / H[i]) || 1; pos.push(x, y, z); nor.push(Math.sin(a) / W[i] / l, Math.cos(a) / H[i] / l, i < 2 ? 0.6 : 0); body.push(0.5 - z, Math.cos(a), 0, Math.sin(a) < 0 ? -1 : 1); if (i && k) { const q = i * (n + 1) + k, p = q - n - 1; ix.push(p - 1, q - 1, p, p, q - 1, q); } } });
  const fin = (l, m) => { const at = pos.length / 3; for (const [x, y, z] of l) { pos.push(x, y, z); nor.push(...m); body.push(0.5 - z, y > 0 ? 0.6 : -0.3, 1, 1); } for (let i = 1; i < l.length - 1; i++) ix.push(at, at + i, at + i + 1); };
  fin([[0, 0.0, -0.33], [0, 0.10, -0.44], [0, 0.20, -0.60], [0, 0.13, -0.57], [0, 0.0, -0.47]], [1, 0.4, 0]); fin([[0, 0.0, -0.33], [0, 0.0, -0.47], [0, -0.12, -0.57], [0, -0.18, -0.60], [0, -0.09, -0.44]], [1, 0.4, 0]); // the tail
  fin([[0, 0.13, 0.18], [0, 0.235, 0.06], [0, 0.20, -0.02], [0, 0.10, -0.16]], [1, 0.5, 0]); if (fine) { fin([[0, 0.06, -0.20], [0, 0.115, -0.29], [0, 0.04, -0.30]], [1, 0.5, 0]); fin([[0, -0.10, -0.10], [0, -0.17, -0.22], [0, -0.06, -0.24]], [1, -0.2, 0]); }
  for (const s of [-1, 1]) fin([[s * 0.075, -0.03, 0.22], [s * 0.21, -0.06, 0.10], [s * 0.19, -0.06, 0.04], [s * 0.08, -0.04, 0.12]], [0, 1, 0]); // out to the sides
  return { pos, nor, body, ix };
}

export function createShoals(scene, C, Q) {
  const { U, n, shade } = C, EACH = { low: 5, mid: 7, high: 9 }[Q.level] || 7, MOST = { low: 26, mid: 44, high: 70 }[Q.level] || 44, big = uniform(1), wet = float(1).sub(smoothstep(0.35, 0.8, U.ice)), t = U.time;
  const f = shape(Q.level !== 'low'), g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(f.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(f.nor, 3)); g.setAttribute('aBody', new THREE.Float32BufferAttribute(f.body, 4)); g.setIndex(f.ix);
  const at = new THREE.InstancedBufferAttribute(new Float32Array(MOST * EACH * 4), 4), me = new THREE.InstancedBufferAttribute(new Float32Array(MOST * EACH * 4), 4); g.setAttribute('iAt', at); g.setAttribute('iMe', me); g.instanceCount = 0;
  const A = attribute('iAt', 'vec4'), B = attribute('iMe', 'vec4'), body = attribute('aBody', 'vec4'), turn = A.z.greaterThan(0.5).select(float(1), float(-1));
  // Round and round, each on a ring of its own, now a little higher, now a little lower.
  const a = t.mul(B.x.mul(0.5).add(0.62)).mul(turn).add(B.y.mul(6.2832)), R = B.x.mul(0.36).add(0.20).add(sin(t.mul(0.9).add(B.y.mul(20))).mul(0.05)), cx = cos(a).mul(R), cz = sin(a).mul(R).mul(0.86), hx = sin(a).negate().mul(turn), hz = cos(a).mul(turn), lift = sin(t.mul(1.15).add(B.z.mul(30))).mul(0.045).add(0.012);
  // The one that leaps: up out of the water, over, and back in; the rest of the time it swims with the others.
  const T = A.z.mul(2.6).add(3.4), clock = t.add(A.z.mul(17)), u = fract(clock.div(T)).mul(T).div(0.95), turnNo = floor(clock.div(T)), way = fract(turnNo.mul(0.381).add(A.z)).mul(6.2832), jump = B.w.mul(step(u, 1)), fx = cos(way), fz = sin(way), over = u.sub(0.5).mul(0.95);
  const X = mix(cx, fx.mul(over), jump), Z = mix(cz, fz.mul(over), jump), Y = mix(lift, u.mul(float(1).sub(u)).mul(2.5).sub(0.06), jump), dx = mix(hx, fx, jump), dz = mix(hz, fz, jump), up = mix(cos(t.mul(1.15).add(B.z.mul(30))).mul(0.10), float(1).sub(u.mul(2)).mul(1.05), jump), roll = mix(turn.mul(-0.42), sin(u.mul(3.1)).mul(0.5), jump), size = B.z.mul(0.12).add(0.46).mul(big);
  const spin = (p) => { const x1 = p.x.mul(cos(roll)).sub(p.y.mul(sin(roll))), y1 = p.x.mul(sin(roll)).add(p.y.mul(cos(roll))), y2 = y1.mul(cos(up)).add(p.z.mul(sin(up))), z2 = p.z.mul(cos(up)).sub(y1.mul(sin(up))); return vec3(x1.mul(dz).add(z2.mul(dx)), y2, z2.mul(dz).sub(x1.mul(dx))); };
  const beat = sin(t.mul(B.x.mul(5).add(11)).sub(body.x.mul(5.2)).add(B.y.mul(9))).mul(body.x.mul(body.x)).mul(0.15), m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, roughness: 0.28, metalness: 0.05 });
  m.positionNode = spin(positionLocal.add(vec3(beat, 0, 0)).mul(size)).add(vec3(A.x.add(X.mul(big)), Y.add(WATER), A.y.add(Z.mul(big)))).add(vec3(0, wet.sub(1), 0)); // under the ice nobody sees them
  m.normalNode = transformNormalToView(varying(spin(normalLocal))).normalize();
  const kind = varying(A.w), b = varying(body), own = varying(B.y), pick = (key) => { let c = vec3(...KINDS[0][key]); for (let i = 1; i < KINDS.length; i++) c = mix(c, vec3(...KINDS[i][key]), step(i - 0.5, kind)); return c; }, is = (i) => step(i - 0.5, kind).mul(step(kind, i + 0.5)), high = b.y.add(sin(b.x.mul(9)).mul(0.06));
  let coat = mix(mix(pick('belly'), pick('flank'), smoothstep(-0.55, 0.05, high)), pick('back'), smoothstep(0.30, 0.78, high));
  if (Q.level !== 'low') { // scales, the line along the side, gills, marks, and an eye
    const s = vec2(b.x.mul(34), b.y.mul(5.5)), row = floor(s.y), q = fract(vec2(s.x.add(row.mul(0.5)), s.y)).sub(0.5), scale = smoothstep(0.30, 0.62, length(q)), stripes = smoothstep(0.15, 0.55, sin(b.x.mul(58).add(b.y.mul(5)))).mul(smoothstep(0.1, 0.45, b.y)), bars = smoothstep(0.25, 0.75, sin(b.x.mul(34).add(0.8))).mul(smoothstep(-0.35, 0.3, b.y)), spots = smoothstep(0.62, 0.72, n(vec2(b.x.mul(1.3), b.y.mul(0.16).add(own))).g).mul(smoothstep(0.05, 0.4, b.y));
    coat = coat.mul(scale.mul(0.16).oneMinus()).mul(smoothstep(0.05, 0.0, abs(b.y.sub(0.06))).mul(0.22).oneMinus()).mul(smoothstep(0.012, 0.0, abs(b.x.sub(0.19).add(b.y.mul(b.y).mul(0.03)))).mul(0.45).oneMinus()); coat = coat.mul(max(max(stripes.mul(is(1)), bars.mul(is(3))), spots.mul(is(0))).mul(0.62).oneMinus());
    const e = length(vec2(b.x.sub(0.085).mul(9), b.y.sub(0.22).mul(1.15))); coat = mix(coat, mix(vec3(0.02), vec3(0.95, 0.86, 0.45), smoothstep(0.13, 0.19, e)), smoothstep(0.34, 0.27, e).mul(step(b.z, 0.5)));
  }
  coat = mix(coat, pick('fin').mul(sin(b.x.mul(90).add(b.y.mul(20))).mul(0.12).add(0.95)), b.z); const sunk = smoothstep(WATER + 0.035, WATER - 0.05, positionWorld.y); m.colorNode = shade(mix(coat, vec3(0.10, 0.27, 0.28), sunk.mul(0.55))); m.emissiveNode = m.colorNode.mul(0.12);
  if (Q.plain) plainly(C, m, tone('fish'), null);
  const fish = new THREE.Mesh(g, m); fish.frustumCulled = false; fish.receiveShadow = Q.level === 'high'; fish.name = 'shoal'; scene.add(fish);

  // The water over them: a lighter patch that glitters, rings where a back broke the surface, two more for the one that leapt.
  const pg = new THREE.InstancedBufferGeometry(), sheet = new THREE.PlaneGeometry(3.2, 3.2).rotateX(-Math.PI / 2); for (const k of ['position', 'normal', 'uv']) pg.setAttribute(k, sheet.attributes[k]); pg.setIndex(sheet.index); const pool = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4); pg.setAttribute('iAt', pool); pg.instanceCount = 0;
  const P = attribute('iAt', 'vec4'), w = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }); w.positionNode = positionLocal.mul(vec3(big, 1, big)).add(vec3(P.x, WATER + 0.014, P.y));
  const V = varying(P), p = positionWorld.xz.sub(V.xy).div(big), far = length(p), ring = (c, age, wide) => { const r = length(p.sub(c)); return smoothstep(0.045, 0.0, abs(r.sub(age.mul(wide)))).add(smoothstep(0.03, 0.0, abs(r.sub(age.mul(wide * 0.62)))).mul(0.6)).mul(smoothstep(1, 0.25, age)).mul(smoothstep(0, 0.05, age)); };
  let foam = float(0); for (let i = 0; i < (Q.level === 'low' ? 2 : 4); i++) { const c = t.mul(0.42).add(V.z.mul(9)).add(i * 0.27), k = floor(c), s = vec2(sin(k.mul(12.9).add(V.z.mul(40)).add(i * 3.1)), cos(k.mul(7.7).add(V.z.mul(23)).add(i * 5.3))).mul(0.52); foam = foam.add(ring(s, fract(c), 0.42).mul(0.55)); }
  { const T2 = V.z.mul(2.6).add(3.4), c = t.add(V.z.mul(17)), s = fract(c.div(T2)).mul(T2), q = fract(floor(c.div(T2)).mul(0.381).add(V.z)).mul(6.2832), d = vec2(cos(q), sin(q)); foam = foam.add(ring(d.mul(-0.45), min(s.div(1.5), 1), 0.75)).add(ring(d.mul(0.45), min(max(s.sub(0.9), 0).div(1.7), 1), 1.0).mul(1.4)).add(smoothstep(0.22, 0.05, length(p.sub(d.mul(0.45)))).mul(smoothstep(0.88, 0.94, s)).mul(smoothstep(1.35, 0.95, s))); }
  const glitter = smoothstep(0.58, 0.72, n(positionWorld.xz.mul(0.62).add(vec2(t.mul(0.045), t.mul(-0.03)))).a).mul(smoothstep(0.42, 0.6, n(positionWorld.xz.mul(0.4).sub(t.mul(0.03))).r)), soft = smoothstep(1.35, 0.25, far.add(n(positionWorld.xz.mul(0.35)).a.sub(0.5).mul(0.5)));
  w.colorNode = shade(mix(vec3(0.17, 0.52, 0.50), vec3(0.88, 0.97, 1.0), min(foam.mul(0.8).add(glitter.mul(0.35)), 1))); w.opacityNode = min(soft.mul(0.34).add(foam.mul(0.42).mul(smoothstep(1.55, 1.2, far))).add(glitter.mul(soft).mul(0.16)), 0.9).mul(wet);
  if (Q.plain) { plainly(C, w, tone('shallow'), null, false); w.opacityNode = step(far, 1.35).mul(wet).mul(0.7); }
  const patch = new THREE.Mesh(pg, w); patch.frustumCulled = false; patch.renderOrder = 2; patch.name = 'shoal water'; scene.add(patch); let was = '';
  return {
    /** list: { i, x, y, left }: where shoals are in the picture and how much they still hold; dist: how far away the eye is. From far off they are drawn larger. */
    draw(list, dist) {
      big.value = 1 + 0.55 * Math.min(1, Math.max(0, (dist - 15) / 26)); let key = ''; if (list.length > MOST) list.length = MOST; for (const o of list) key += o.i + (o.left < 60 ? 'a' : o.left < 130 ? 'b' : 'c'); if (key === was) return; was = key; let k = 0;
      list.forEach((o, j) => { const s = any(o.x, o.y, 1), sort = Math.floor(any(o.x >> 3, o.y >> 3, 2) * KINDS.length); pool.setXYZW(j, o.x, o.y, s, 0); const many = Math.max(3, Math.round(EACH * Math.min(1, 0.35 + o.left / 200))); for (let i = 0; i < many; i++, k++) { at.setXYZW(k, o.x, o.y, s, sort); me.setXYZW(k, any(o.x, i, 3), (i + any(o.y, i, 4) * 0.6) / many, any(i, o.x + o.y, 5), i ? 0 : 1); } });
      g.instanceCount = k; pg.instanceCount = list.length; at.needsUpdate = me.needsUpdate = pool.needsUpdate = true; fish.visible = patch.visible = k > 0;
    },
    dispose() { scene.remove(fish, patch); for (const o of [g, pg, sheet, m, w]) o.dispose(); },
  };
}
