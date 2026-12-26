// Villagers, soldiers, riders, engines, ships, aircraft and animals. Each was made in full detail and baked onto a light body (tools/art/cast.py, castbake.py, folkbake.py);
// shoulders, elbows, hips and knees move on the graphics card. One draw a kind.
import { at } from '../files.js';
import * as THREE from 'three/webgpu';
import { TEX, people } from './textures.js';
import { Fn, If, attribute, texture, varyingProperty, positionLocal, transformNormalToView, vec3, vec2, float, mix, step, sin, cos, abs, max, min, fract, sign, smoothstep, exp, uv, cross, varying } from 'three/tsl';

export const POSE = { idle: 0, walk: 1, hit: 2, shoot: 3, work: 4, die: 5, lie: 6 }, TEAM_PAINT = 2.35;
const SHOOTS = new Set(['fowler', 'horsebow', 'gunner', 'skirmisher', 'mangonel', 'bombard', 'gunship', 'galley', 'boltcart', 'stonecaster', 'own_vessany', 'own_quenlow', 'own_oyuun', 'own_tirrash', 'own_ombari', 'trooper', 'grenadier', 'marksman', 'fieldgun', 'carrier', 'flyer', 'ironclad', 'tank', 'rover', 'charger.1', 'charger.2', 'charger.3', 'raider.1', 'raider.2', 'raider.3']);
export const shoots = (type, tier = 0) => SHOOTS.has(type) || (tier > 0 && SHOOTS.has(`${type}.${tier}`));
/** Who stands in for a figure that is not there. */
const STAND = { skirmisher: 'fowler', horsebow: 'fowler', gunner: 'fowler', camel: 'outrider', tusker: 'ironrider', mangonel: 'stonecaster', bombard: 'boltcart', petard: 'settler', friar: 'settler', regent: 'hewer', trader: 'firewagon', trooper: 'gunner', grenadier: 'gunner', marksman: 'gunner', raider: 'outrider', charger: 'ironrider', tank: 'bombard', rover: 'outrider', fieldgun: 'bombard', carrier: 'bombard', ironclad: 'gunship', flyer: 'boltcart', wolf: 'boar' };

/** The bodies from tools/art/folkpack.py: corners, where they lie on the picture, the joints each hangs on and how much it follows them. */
export async function loadFigures() {
  const [map, raw] = await Promise.all([fetch(at('models/folk.json')).then((r) => r.json()), fetch(at('models/folk.bin')).then((r) => { if (!r.ok) throw new Error('Missing figures'); return r.arrayBuffer(); })]), out = {};
  for (const [name, f] of Object.entries(map.figures)) out[name] = { ...f, body: null, get() {
    if (f.body) return f.body; const n = f.corners; let q = f.at; const take = (T, k) => { const a = new T(raw, q, k); q += (k * T.BYTES_PER_ELEMENT + 3) & ~3; return a; }, p = take(Int16Array, n * 3), nn = take(Int8Array, n * 3), u = take(Uint16Array, n * 2), j = take(Uint8Array, n), w1 = take(Uint8Array, n), w2 = take(Int8Array, n), T = take(Uint16Array, f.triangles * 3), P = new Float32Array(n * 3), N = new Float32Array(n * 3), UV = new Float32Array(n * 2), J = new Float32Array(n * 4), K = new Float32Array(n * 4);
    for (let i = 0; i < n * 3; i++) { P[i] = p[i] / 32767 * f.size; N[i] = nn[i] / 127; } for (let i = 0; i < n * 2; i++) UV[i] = u[i] / 65535; for (let i = 0; i < n; i++) { const [role, x, y, z, a, b, c, d] = f.joints[j[i]]; J.set([x, y, z, role], i * 4); K.set(role === 16 || role === 17 ? [a, b, c, d] : [w1[i] / 255, w2[i] / 127, c, d], i * 4); }
    return (f.body = { position: new THREE.BufferAttribute(P, 3), normal: new THREE.BufferAttribute(N, 3), uv: new THREE.BufferAttribute(UV, 2), aJoint: new THREE.BufferAttribute(J, 4), aBend: new THREE.BufferAttribute(K, 4), index: new THREE.BufferAttribute(new Uint16Array(T), 1) });
  } }; return out;
}
// the sheets of the later ages come when somebody first needs them
const coming = new Map(); function sheetReady(name) { if (TEX[name]) return true; if (!coming.has(name)) coming.set(name, people(name, name.startsWith('fleet') ? TEX.big || 512 : TEX.cell || 512, name.startsWith('fleet') ? 1 : 4).then((t) => { TEX[name] = t; }, () => coming.delete(name))); return false; }

export function createTroops(scene, CX, bases) {
  const { U, shade } = CX, pools = new Map(), vX = varyingProperty('vec3', 'vTroopX'), vY = varyingProperty('vec3', 'vTroopY');
  const turnX = (v, a) => { const c = cos(a), s = sin(a); return vec3(v.x, v.y.mul(c).sub(v.z.mul(s)), v.y.mul(s).add(v.z.mul(c))); };
  function material(kind, [FOLK, WAY]) {
    const mounted = kind === 'horse', engine = kind === 'engine', beast = kind === 'beast', boat = kind === 'boat', still = kind === 'still', air = kind === 'air', strider = kind === 'strider', stiff = engine || boat || still || air, limbs = !stiff && !beast;
    const mat = new THREE.MeshStandardNodeMaterial({ roughness: 0.72 }), A = attribute('iAnim', 'vec4'), P = attribute('iPos', 'vec4'), J = attribute('aJoint', 'vec4'), K = attribute('aBend', 'vec4'), pv = J.xyz, paint = attribute('iColor', 'vec4');
    mat.positionNode = Fn(() => {
      const p = positionLocal.toVar(), ex = vec3(1, 0, 0).toVar(), ey = vec3(0, 1, 0).toVar(), t = U.time.sub(A.y).toVar(), ph = A.z.mul(6.2832), st = A.x, is = (k) => abs(st.sub(k)).lessThan(0.5), on = (k) => abs(J.w.sub(k)).lessThan(0.5), v2 = (a, b) => vec2(a, b), slow = sin(U.time.mul(1.3).add(ph));
      // every limb: how far its first and its second joint are bent
      const legA = v2(0, 0).toVar(), legB = v2(0, 0).toVar(), arm = v2(slow.mul(0.03).add(0.12), -0.30).toVar(), lance = v2(slow.mul(0.02).sub(0.10), -0.95).toVar(), off = v2(slow.mul(-0.02).add(0.10), -0.75).toVar(), bow = v2(0.05, -0.35).toVar(), draw = v2(slow.mul(0.03).add(0.10), -0.35).toVar(), aim = slow.mul(0.015).toVar(), pike = float(-1.38).toVar(), ward = float(-0.10).toVar();
      const lean = float(0).toVar(), hop = sin(U.time.mul(1.9).add(ph)).mul(stiff ? 0 : 0.005).toVar(), kick = float(0).toVar(), roll = float(0).toVar(), ram = float(0).toVar(), beam = float(-0.42).toVar(), fall = float(0).toVar(), nod = sin(U.time.mul(0.9).add(ph.mul(3))).mul(0.06).add(beast ? smoothstep(-0.2, 0.25, sin(U.time.mul(0.21).add(ph.mul(5)))).mul(0.75) : 0).toVar();
      If(is(1), () => {
        const w = U.time.mul(strider ? 5.2 : mounted ? 12 : beast ? 13 : 10.5).add(ph), s = sin(w), c = cos(w), big = strider ? 0.40 : mounted ? 0.62 : 0.56; legA.assign(v2(s.mul(big), max(c.negate(), 0).mul(strider ? 0.55 : mounted || beast ? 0.85 : 0.95))); legB.assign(v2(s.mul(-big), max(c, 0).mul(strider ? 0.55 : mounted || beast ? 0.85 : 0.95)));
        hop.assign(abs(c).mul(still || air ? 0 : engine ? 0.008 : mounted || strider ? 0.075 : 0.032)); nod.assign(s.mul(0.05)); lean.assign(stiff || beast || strider ? 0 : mounted ? 0.05 : 0.09); roll.assign(U.time.mul(3.2));
        const k = mounted ? 0.10 : 0.40; arm.assign(v2(s.mul(-k).add(0.10), -0.50)); lance.assign(v2(s.mul(k * -0.25).add(0.02), -0.95)); off.assign(v2(s.mul(k * 0.6).sub(0.05), -0.75)); bow.assign(v2(s.mul(k * 0.8), -0.40)); draw.assign(v2(s.mul(-k), -0.50)); aim.assign(sin(w.mul(2)).mul(0.03).add(0.06)); pike.assign(s.mul(0.05).sub(1.22)); })
        .ElseIf(is(2), () => { const f = fract(t.mul(A.w)), up = smoothstep(0.0, 0.22, f).mul(float(1).sub(smoothstep(0.24, 0.34, f))), down = smoothstep(0.24, 0.34, f).mul(float(1).sub(smoothstep(0.45, 0.9, f)));
          arm.assign(v2(up.mul(-1.8).sub(down.mul(0.70)).sub(0.10), up.mul(-0.6).add(down.mul(0.15)).sub(0.30))); lance.assign(v2(up.mul(0.75).sub(down.mul(0.90)).sub(0.10), up.mul(-0.30).add(down.mul(0.82)).sub(0.95))); pike.assign(0.03); off.assign(v2(-0.20, -0.90)); aim.assign(-0.42); ward.assign(-0.18);
          lean.assign(stiff ? 0 : down.mul(0.22).sub(up.mul(0.1))); nod.assign(down.mul(0.4)); if (limbs && !mounted) { legA.assign(v2(0.22, 0.10)); legB.assign(v2(down.mul(-0.16).sub(0.24), down.mul(0.2).add(0.24))); } ram.assign(down.mul(0.55).sub(up.mul(0.35))); })
        .ElseIf(is(3), () => { const f = min(t.mul(A.w), 1), shot = smoothstep(0.0, 0.05, f).mul(exp(f.mul(-9))), pull = smoothstep(0.35, 0.9, f); bow.assign(v2(smoothstep(0.75, 1.0, f).mul(0.10).sub(1.46), -0.04)); draw.assign(v2(pull.mul(-0.30).sub(0.80), pull.mul(-0.50).sub(1.45))); arm.assign(v2(float(-1.45).sub(shot.mul(0.5)), -0.1)); lance.assign(v2(mix(float(-0.85), float(-2.30), pull), mix(float(-0.10), float(-0.75), pull))); pike.assign(-0.12); off.assign(v2(-0.45, -0.70)); aim.assign(float(-0.42).sub(shot.mul(0.14)));
          lean.assign(shot.mul(boat || air ? 0 : -0.07)); if (limbs && !mounted) { legA.assign(v2(0.20, 0.08)); legB.assign(v2(-0.22, 0.20)); } ram.assign(shot.mul(0.5)); kick.assign(shot.mul(engine ? 0.14 : 0)); beam.assign(mix(float(1.35), float(-0.42), smoothstep(0.12, 0.85, f))); })
        .ElseIf(is(4), () => { const f = fract(U.time.mul(1.05).add(A.z)), up = smoothstep(0.0, 0.42, f).mul(float(1).sub(smoothstep(0.44, 0.58, f))); arm.assign(v2(up.mul(-1.75).sub(0.35), up.mul(-0.45).sub(0.25))); off.assign(v2(up.mul(-1.25).sub(0.30), up.mul(-0.35).sub(0.55))); lean.assign(stiff ? 0 : float(0.26).sub(up.mul(0.26))); if (limbs) { legA.assign(v2(0.16, 0.10)); legB.assign(v2(-0.24, 0.30)); } })
        .ElseIf(is(5), () => { fall.assign(smoothstep(0.0, 0.55, t)); fall.mulAssign(fall); legA.assign(v2(fall.mul(0.45), fall.mul(0.5))); legB.assign(v2(fall.mul(-0.30), fall.mul(0.9))); arm.assign(v2(fall.mul(-1.2), -0.4)); lance.assign(arm); off.assign(v2(fall.mul(-0.7), -0.6)); bow.assign(off); draw.assign(arm); pike.assign(fall.mul(1.2).sub(1.38)); ward.assign(fall.mul(-0.8)); nod.assign(0); })
        .ElseIf(is(6), () => { fall.assign(1); legA.assign(v2(0.35, 0.3)); legB.assign(v2(-0.35, 0.3)); nod.assign(0.1); });
      const a = v2(0, 0).toVar(), tilt = float(0).toVar(), part = float(1).toVar(), to = (f) => () => { a.assign(f()); }, own = on(16).or(on(17)).toVar();
      If(on(1), to(() => legA)).ElseIf(on(2), to(() => legB)).ElseIf(on(3), to(() => arm)).ElseIf(on(19).or(on(16)), to(() => lance)).ElseIf(on(4), to(() => v2(nod.mul(0.6), 0))).ElseIf(on(5).or(on(17)), to(() => off)).ElseIf(on(6), to(() => v2(nod.add(hop.mul(1.4)), 0))).ElseIf(on(7), to(() => v2(sin(U.time.mul(2).add(ph)).mul(0.12).sub(abs(legA.x).mul(0.5)), 0))).ElseIf(on(8), to(() => v2(roll, 0))).ElseIf(on(9), to(() => v2(beam, 0))).ElseIf(on(11), to(() => bow)).ElseIf(on(18), to(() => draw)).ElseIf(on(14), to(() => v2(aim, 0))).ElseIf(on(13), to(() => v2(fract(U.time.mul(0.24).add(pv.x.mul(7)).add(A.z)).mul(6.2832), 0)));
      if (limbs) If(own, () => { const g = on(16).select(pike, ward).sub(a.x).sub(a.y), h = vec3(pv.x, K.x, K.y); p.assign(turnX(p.sub(h), g).add(h)); tilt.assign(g); });      // a spear and a shield keep their own slant in the moving hand
      const w1 = own.select(1, K.x), w2 = own.select(1, K.y), first = a.x.mul(w1), second = a.y.mul(w2), low = vec3(pv.x, K.z, K.w); if (!stiff) p.assign(turnX(p.sub(low), second).add(low)); p.assign(turnX(p.sub(pv), first).add(pv)); ey.assign(turnX(ey, first.add(second).add(tilt))); If(on(10), () => { p.z.addAssign(ram); }); p.z.subAssign(kick);
      if (air || engine) If(on(15), () => { const g = U.time.mul(is(5).select(4, 26)), c = cos(g), s = sin(g), q = p.sub(pv), rot = (v) => vec3(v.x.mul(c).add(v.z.mul(s)), v.y, v.z.mul(c).sub(v.x.mul(s))); p.assign(rot(q).add(pv)); ex.assign(rot(ex)); ey.assign(rot(ey)); });
      if (air) If(on(20), () => { const g = U.time.mul(is(5).select(3, 31)), c = cos(g), s = sin(g), q = p.sub(pv), rot = (v) => vec3(v.x.mul(c).sub(v.y.mul(s)), v.x.mul(s).add(v.y.mul(c)), v.z); p.assign(rot(q).add(pv)); ex.assign(rot(ex)); ey.assign(rot(ey)); });      // a propeller
      if (boat) If(on(12), () => { const w = U.time.mul(2.6).add(ph), out = abs(p.x).sub(abs(pv.x)), row = is(1).select(1, 0.0); p.z.addAssign(out.mul(sin(w).mul(0.55).mul(row))); p.y.addAssign(out.mul(cos(w).max(-0.2).mul(0.42).mul(row).add(float(1).sub(row).mul(0.22)))); });
      if (!stiff) { const l = lean.mul(on(1).or(on(2)).select(float(1).sub(w1), 1)), o = vec3(0, mounted ? 0.7 : 0.45, 0); p.assign(turnX(p.sub(o), l).add(o)); ey.assign(turnX(ey, l)); } p.y.addAssign(hop);
      if (boat || air) { // the sea lifts and rolls her; when she is lost she heels over and goes down
        const sink = is(5).select(min(t, 6), 0), g = sin(U.time.mul(0.9).add(ph)).mul(air ? 0.030 : 0.040).add(air ? is(5).select(0, A.w) : 0).add(smoothstep(0.0, air ? 1.2 : 3.0, sink).mul(0.75).mul(step(0.5, fract(A.z.mul(7))).mul(2).sub(1))), k = sin(U.time.mul(1.15).add(ph.mul(1.7))).mul(0.022).add(is(1).select(air ? 0.13 : -0.02, 0)).sub(smoothstep(0.5, 4.5, sink).mul(air ? -0.8 : 0.35)), c = cos(g), s = sin(g), tip = (v) => { const q = turnX(v, k); return vec3(q.x.mul(c).sub(q.y.mul(s)), q.x.mul(s).add(q.y.mul(c)), q.z); };
        p.assign(tip(p)); ex.assign(tip(ex)); ey.assign(tip(ey)); p.y.addAssign(sin(U.time.mul(1.3).add(ph)).mul(air ? 0.06 : 0.025).sub(sink.mul(sink).mul(air ? 1.6 : 0.075)));
      } else If(fall.greaterThan(0.001), () => { const g = fall.mul(engine ? 0.35 : 1.45).mul(step(0.5, fract(A.z.mul(7))).mul(2).sub(1)), c = cos(g), s = sin(g), rot = (v) => vec3(v.x.mul(c).sub(v.y.mul(s)), v.x.mul(s).add(v.y.mul(c)), v.z); p.assign(rot(p)); ex.assign(rot(ex)); ey.assign(rot(ey)); p.y.addAssign(fall.mul(0.1).sub(is(6).select(0, max(t.sub(2.5), 0).mul(0.22)))); });
      const c = cos(P.w), s = sin(P.w), yaw = (v) => vec3(v.x.mul(c).add(v.z.mul(s)), v.y, v.z.mul(c).sub(v.x.mul(s))); vX.assign(yaw(ex)); vY.assign(yaw(ey)); return yaw(p).mul(0.88).add(P.xyz);
    })();
    // rgb = paint with the shade of its hollows, a = how much of it is the player's colour; rgb = where the spot faces, a = metal, or glow at the very top
    const layer = varying(paint.w).add(0.5).toInt(), skin = texture(FOLK, uv()).depth(layer), way = texture(WAY, uv()).depth(layer), n = way.xyz.mul(2).sub(1), N = vX.mul(n.x).add(vY.mul(n.y)).add(cross(vX, vY).mul(n.z)).normalize(), metal = smoothstep(0.1, 0.4, way.a), glow = smoothstep(0.75, 0.95, way.a);
    const cloth = skin.rgb.mul(varying(paint.xyz)).mul(TEAM_PAINT), painted = mix(skin.rgb, cloth, skin.a).mul(mix(float(1.24), float(0.95), metal)).mul(glow.mul(0.7).oneMinus());
    mat.normalNode = transformNormalToView(N).normalize(); mat.colorNode = shade(mix(painted, vec3(0.75, 0.8, 0.86), U.snow.mul(smoothstep(0.62, 0.97, N.y)).mul(0.35))); mat.emissiveNode = shade(skin.rgb.mul(vec3(1.5, 0.75, 0.25))).mul(glow).add(shade(painted).mul(0.10)); mat.roughnessNode = mix(float(0.88), float(0.34), metal); mat.metalnessNode = metal.mul(0.35); return mat;
  }
  const mats = new Map(), dress = (kind, sheet) => { const k = kind + sheet; if (!mats.has(k)) mats.set(k, material(kind, TEX[sheet])); return mats.get(k); };
  /** The figure for a name such as hewer.2 or settler.6f: itself, else the next one below it, else the kind it comes from. */
  function find(type) {
    const F = TEX.figures, [k, v = ''] = type.split('.'), f = v.endsWith('f') ? 'f' : ''; let late = false; const ok = (n) => { if (!F[n]) return false; if (sheetReady(F[n].sheet)) return true; late = true; return false; }; let n = parseInt(v, 10) || 0; const n0 = n; let r = v && !n && v !== 'f' && ok(type) ? type : null;
    for (; n > 0 && !r; n--) if (ok(`${k}.${n}${f}`)) r = `${k}.${n}${f}`; r ||= f && ok(k + '.f') ? k + '.f' : ok(k) ? k : null; if (!r && !bases[k]) for (let up = n0 + 1; up < 5 && !r; up++) if (ok(`${k}.${up}`)) r = `${k}.${up}`; r ||= bases[k] ? find(bases[k]).name : STAND[k] ? find(STAND[k]).name : null; return { name: r, late };
  }
  function pool(type) {
    let p = pools.get(type); if (p && !(p.late && performance.now() - p.asked > 400)) return p; const { name, late } = find(type); if (p) { p.asked = performance.now(); if (p.name === name) { p.late = late; return p; } scene.remove(p.mesh); p.mesh.geometry?.dispose(); }
    if (!name) { pools.set(type, p = { g: {}, n: 0, max: 0, mesh: {}, name, late, asked: performance.now() }); return p; } const f = TEX.figures[name], body = f.get(), g = new THREE.InstancedBufferGeometry(), max = 420; for (const k of ['position', 'normal', 'uv', 'aJoint', 'aBend']) g.setAttribute(k, body[k]); g.setIndex(body.index);
    const pos = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4), anim = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4), color = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); for (const a of [pos, anim, color]) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iPos', pos); g.setAttribute('iAnim', anim); g.setAttribute('iColor', color); g.instanceCount = 0;
    const mesh = new THREE.Mesh(g, dress(f.kind, f.sheet)); mesh.frustumCulled = false; mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh); p = { g, pos, anim, color, max, n: 0, mesh, layer: f.layer, name, late, asked: performance.now() }; pools.set(type, p); return p;
  }
  return {
    /** Waits until the sheet of a figure has come in; for pictures of it. */
    async ready(type) { for (let i = 0; i < 100 && find(type).late; i++) await new Promise((r) => setTimeout(r, 120)); },
    figure: (type) => TEX.figures[find(type).name] || TEX.figures[find('settler').name],
    begin() { for (const p of pools.values()) p.n = 0; },
    add(type, x, y, z, yaw, state, start, phase, speed, c) { const p = pool(type), i = p.n; if (i >= p.max) return; p.pos.setXYZW(i, x, y, z, yaw); p.anim.setXYZW(i, state, start, phase, speed); p.color.setXYZW(i, c.r, c.g, c.b, p.layer); p.n++; },
    end() { for (const p of pools.values()) { p.g.instanceCount = p.n; p.mesh.visible = p.n > 0; if (p.n) p.pos.needsUpdate = p.anim.needsUpdate = p.color.needsUpdate = true; } },
  };
}
/** The name of the figure for a unit: what it has been improved to, the age its people live in, man or woman. */
const ERAS = { settler: [5, 6, 7, 8], friar: [5, 6, 7, 8], trader: [6, 7, 8], cog: [5, 7, 8] };
export function lookOf(type, tier = 0, charter = 1, id = 0) { if (type === 'tank') return `charger.${tier + 1}`; if (type === 'rover') return `raider.${tier + 1}`; let v = ''; if (ERAS[type]) { for (const a of ERAS[type]) if (charter >= a) v = String(a); } else if (tier) v = String(tier); if (type === 'settler' && id % 2) v += 'f'; return v ? `${type}.${v}` : type; }
