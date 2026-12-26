// Paints the block models of src/blocks. One material for all of them: it knows what a face is made of, lays the real surface of that stuff on it in its true
// size, and lets light, rain, dust, moss, snow and fire work on it. No pictures per building, no unwrapping: a new building is finished the moment it is built.
import * as THREE from 'three/webgpu';
import { attribute, positionGeometry, positionWorld, positionLocal, cameraPosition, normalLocal, normalWorldGeometry, vec2, vec3, vec4, float, int, mix, step, abs, floor, fract, sin, cos, dot, max, min, fwidth, smoothstep, clamp, texture, texture3D, uniform, uniformArray, varying, normalize, reflect, transformNormalToView, faceDirection, Fn, Discard } from 'three/tsl';
import { TEX } from './textures.js';
import { SKINS, PANES } from '../blocks/skins.js';
import { order, hold, release } from './mason.js';
import { leafMaterial } from './green.js';
import { leavesOf } from './leaves.js';

const wool = (q) => fract(sin(dot(q, vec2(12.9898, 78.233))).mul(43758.5453)), one = (t) => float(1).sub(t);
/** Has the real surfaces on (true) or plain paint, to compare. */
export const surfaces = { on: true };
let blank = null; const open = () => { if (blank) return blank; blank = new THREE.Data3DTexture(new Uint8Array([255, 128]), 1, 1, 1); blank.format = THREE.RGFormat; blank.minFilter = blank.magFilter = THREE.LinearFilter; blank.unpackAlignment = 1; blank.needsUpdate = true; return blank; };
const NO = new THREE.Vector4(-50, -50, -50, 100), ONE = new THREE.Vector3(1, 1, 1);

/** What a yard is covered with, by age: [row of SKINS, colour]. */
const FLOORS = { 1: [10, '#7d6a4c'], 2: [10, '#86714f'], 3: [8, '#8f8470'], 4: [8, '#999080'], 5: [2, '#7f7a70'], 6: [2, '#8d8880'], 7: [6, '#b4b1a8'], 8: [4, '#9aa0a2'] }, PLACE = { me: { 3: [10, '#c2a06c'], 4: [6, '#c9b088'] }, as: { 4: [6, '#a8a294'] }, am: { 3: [10, '#a98f63'], 4: [6, '#c0b493'] }, co: { 6: [14, '#8c877c'], 7: [14, '#85827a'], 8: [14, '#5e5c58'] }, ws: { 7: [6, '#c4b79c'], 8: [6, '#b3ab93'] }, fm: { 8: [6, '#6b655d'] } };
export const floorOf = (q) => (q.key === 'field' ? [10, '#7d6a4c'] : PLACE[q.a > 5 ? q.l : q.r]?.[q.a] || FLOORS[q.a]);
/** How the years show on it: [moss, rust, lamps lit, how worn]. */
const YEARS = (q) => { const wet = { eu: 1, as: 0.8, am: 0.55, me: 0.05 }[q.r] ?? 0.5, a = q.a; return a < 6 ? [[0, 0.5, 0.6, 0.75, 0.7, 0.3][a] * wet, 0.15, [0, 0.12, 0.16, 0.2, 0.24, 0.3][a], 1] : q.l === 'co' ? [0.25, 1, a === 8 ? 0.55 : 0.3, 1.25] : q.l === 'ws' ? [0.2, 0.05, 0.3, 0.45] : [0.05, 0.2, 0.42, 0.5]; };

export function createBlocks(C, Q) {
  const { U, n, shade, snowed } = C, made = {}, mine = (name, d) => uniform(d).onObjectUpdate(({ object }) => object.userData[name] ?? d), lo = mine('lo', NO), size = mine('size', ONE), wear = mine('wear', new THREE.Vector4(0.3, 0.2, 0.2, 1)), floorRow = mine('floor', 10), raised = mine('raised', 1), tall = mine('tall', 1), burnt = mine('burnt', 0), ghost = mine('ghost', 0), hurt = mine('hurt', 0), fall = mine('fall', -1), high = mine('high', 1);
  const air = (at) => { const t = texture3D(open(), at.sub(lo.xyz).div(size.mul(lo.w))); t.onObjectUpdate(({ object }) => object.userData.air || open()); return t; }, lamp = U.sky.dot(vec3(0.3, 0.5, 0.2)).mul(2.2).add(0.12);

  function coat(kindOf) {
    const skin = surfaces.on && !!TEX.build, name = `${kindOf}${skin}`; if (made[name]) return made[name]; const ruin = kindOf === 'ruin';
    const paint = attribute('aPaint', 'vec4'), pan = attribute('aPane', 'vec4'), p = positionGeometry, nr = normalLocal;
    // ── known for a whole face, so worked out at its corners ──
    const code = floor(paint.a.mul(255).add(0.5)), kindV = floor(code.div(32)), ownV = code.mod(2), told = floor(code.mod(32).div(2)), lawn = step(paint.r.mul(1.02), paint.g).mul(step(paint.b.mul(1.2), paint.g)), down = step(0.8, abs(nr.y)).mul(step(p.y, 0.09)).mul(step(kindV, 0.5)).mul(one(ownV)).mul(step(told, 0.5)), row = int(min(kindV, 4).mul(16).add(mix(told, mix(floorRow, float(10), lawn), down)).add(0.5));
    // Phones carry few values from the corners to the pixels, so what a face is made of travels in two: LOOK, and TOLD = picture, upright, kind × 2 + own, number.
    const rows = (f) => uniformArray(SKINS.map((q) => new THREE.Vector4(...f(q))), 'vec4').element(row), LOOK = varying(rows((q) => [q[0], q[1], q[2], q[3]])), TOLD = varying(vec4(rows((q) => [q[4], q[5], 0, 0]).xy, kindV.mul(2).add(ownV), told)), MORE = TOLD.xy, both = floor(TOLD.z.add(0.5)), type = int(floor(TOLD.w.add(0.5))), FRAME = uniformArray(Array.from({ length: 16 }, (_, i) => new THREE.Vector4(...(PANES[i] || PANES[0]).slice(0, 4))), 'vec4').element(type), BARS = uniformArray(Array.from({ length: 16 }, (_, i) => new THREE.Color((PANES[i] || PANES[0])[4])), 'color').element(type);
    const kind = floor(both.div(2)), own = step(0.5, both.mod(2)), glass = step(4.5, kind).mul(step(kind, 5.5)), light = step(5.5, kind).mul(step(kind, 6.5)), stuff = step(kind, 4.5), pure = paint.rgb.pow(vec3(2.2)), base = mix(pure, pure.mul(1.4).add(0.01), own);
    // ── a piece of a ruin: where it has got to ──
    let place = null, turned = nr, soot = float(0), gone = float(0);
    if (ruin) {
      const c = attribute('aChunk', 'vec4'), r = wool(c.xz.add(c.y.mul(3.7))), r2 = wool(c.zx.mul(1.7).add(c.y)), loose = step(0, c.w), early = loose.mul(step(c.w, hurt));
      const wait = one(clamp(c.y.div(high), 0, 1)).mul(0.75).add(r.mul(0.4)), t = mix(max(0, fall.sub(wait)), float(9), early).mul(loose), rest = r.mul(0.14).add(0.05), way = max(0, c.y.sub(rest)), drop = min(t.mul(t).mul(4.2), way), k = drop.div(max(0.08, way)).mul(step(0.001, t)), a = r2.sub(0.5).mul(2.6).mul(k), s = sin(a), o = cos(a), spin = (v) => { const y = v.y.mul(o).sub(v.z.mul(s)), z = v.y.mul(s).add(v.z.mul(o)); return vec3(v.x.mul(o).sub(y.mul(s)), v.x.mul(s).add(y.mul(o)), z); };
      const off = spin(p.sub(c.xyz)); place = c.xyz.add(vec3(off.x, off.y.mul(mix(float(1), float(0.42), k)), off.z)).add(vec3(c.x.mul(0.10).mul(k), drop.negate(), c.z.mul(0.10).mul(k))); place = vec3(place.x, max(place.y, min(p.y, 0.03)), place.z); turned = varying(spin(nr));
      const worn2 = varying(vec2(k, clamp(hurt.sub(abs(c.w)).add(0.30).mul(1.9), 0, 1).mul(smoothstep(0.05, 0.3, hurt)).mul(loose).max(smoothstep(0.2, 1.4, fall).mul(0.35)))); gone = worn2.x; soot = worn2.y;
    }
    // ── how the face lies: u runs along it, v up it ──
    const flat = step(0.8, abs(nr.y)), side = step(abs(nr.z), abs(nr.x)), u = mix(mix(p.x, p.z, side), p.x, flat), up = p.y.div(max(float(0.25), one(nr.y.mul(nr.y)).sqrt())), v = mix(up, p.z.negate(), flat), facing = nr.mul(faceDirection), sunny = normalWorldGeometry.y.mul(faceDirection);
    const around = air(p.add(facing.mul(lo.w.mul(1.2)))), sky = mix(around.r, float(0.9), gone), room = mix(around.g, float(0.5), gone), cloud = n(vec2(p.x.add(p.z.mul(0.63)), p.y.add(p.z.mul(0.31))).mul(0.17)), fleck = n(vec2(u, v).mul(0.83));
    let c = base, rough = float(0.88), normal = null, pic = vec3(1);
    if (skin) {
      const layer = int(floor(MORE.x.add(0.5))), upright = step(0.5, MORE.y), at = vec2(mix(u, v, upright), mix(v.negate(), u, upright)).mul(LOOK.x); pic = texture(TEX.build, at).depth(layer).rgb.div(0.214);
      c = base.mul(mix(vec3(1), pic, LOOK.y.mul(mix(float(1), float(0.5), own)).mul(stuff))); rough = LOOK.w;
      if (Q.fine !== false) { const q = texture(TEX.buildN, at).depth(layer).rgb, dx = q.r.mul(2).sub(1), dy = q.g.mul(2).sub(1), alongU = mix(mix(vec3(1, 0, 0), vec3(0, 0, 1), side), vec3(1, 0, 0), flat), alongV = mix(vec3(0, 1, 0), vec3(0, 0, -1), flat), a = mix(dx, dy.negate(), upright), b = mix(dy, dx, upright), push = alongU.mul(a).add(alongV.mul(b)).mul(LOOK.z.mul(stuff)); normal = transformNormalToView(normalize(turned.add(push))).mul(faceDirection); c = c.mul(mix(float(1), q.b.mul(0.5).add(0.68), stuff.mul(LOOK.y).mul(one(own)))); }
    }
    // ── what the years do: uneven paint, streaks where rain runs down, dirt in corners and at the foot, edges rubbed bare, moss, rust ──
    const mild = one(own.mul(0.6)).mul(stuff), wall = one(flat).mul(step(abs(nr.y), 0.5)), worn = wear.w.mul(mild), W = fleck.a;
    c = c.mul(mix(float(1), cloud.r.mul(0.62).add(0.69), mild));
    c = c.mul(one(smoothstep(0.50, 0.78, n(vec2(u.mul(1.15).add(0.3), v.mul(0.075))).a.mul(0.75).add(W.mul(0.25))).mul(wall).mul(worn).mul(0.34)));
    const corner = smoothstep(0.36, 0.10, room.add(W.sub(0.5).mul(0.16))), rubbed = smoothstep(0.72, 0.86, room.add(W.sub(0.5).mul(0.30))).mul(step(0.12, p.y)), foot = smoothstep(0.46, 0, p.y.add(cloud.a.sub(0.5).mul(0.35))).mul(one(flat)).mul(stuff);
    c = mix(c, c.mul(vec3(0.50, 0.44, 0.37)).add(vec3(0.006, 0.005, 0.003)), corner.mul(worn).mul(0.75).min(0.85)); c = mix(c, c.mul(1.34).add(vec3(0.022)), rubbed.mul(worn).mul(0.55).min(0.8)); c = mix(c, c.mul(0.5).add(vec3(0.050, 0.040, 0.028)), foot.mul(mix(float(0.74), float(0.4), own)));
    const roofy = step(0.5, kind).mul(step(kind, 1.5)), damp = smoothstep(0.50, 0.66, cloud.a.mul(0.65).add(W.mul(0.35)).add(corner.mul(0.10)).add(foot.mul(0.12))).mul(wear.x).mul(mild).mul(max(roofy, max(foot, smoothstep(0.5, 0.9, sunny).mul(0.8)))); c = mix(c, vec3(0.060, 0.088, 0.024).mul(pic.g.mul(0.8).add(0.35)), damp.mul(0.72));
    const iron = max(step(abs(MORE.x.sub(15)), 0.5), step(abs(MORE.x.sub(17)), 0.5)).mul(stuff), rust = smoothstep(0.52, 0.72, cloud.a.mul(0.5).add(W.mul(0.5)).add(corner.mul(0.14))).mul(iron).mul(wear.y).mul(mild); c = mix(c, vec3(0.16, 0.058, 0.021).mul(W.mul(1.3).add(0.4)), rust.mul(0.75)); rough = mix(rough, float(0.95), max(rust, damp));

    // ── windows: bars, a room behind them, the sky in the glass ──
    const pu = pan.x, pv = pan.y, seed = floor(pan.z.mul(255).add(0.5)), framed = step(0.9, pan.w), st = floor(FRAME.w.add(0.5)), lead = step(abs(st.sub(1)), 0.5), paper = step(abs(st.sub(2)), 0.5), screen = step(abs(st.sub(3)), 0.5), hole = step(abs(st.sub(4)), 0.5), gx0 = pu.mul(FRAME.x), gy0 = pv.mul(FRAME.y), gx = mix(u.div(0.27), mix(gx0, gx0.add(gy0), lead), framed), gy = mix(v.div(0.33), mix(gy0, gx0.sub(gy0), lead), framed);
    const fx = fract(gx), fy = fract(gy), dx = min(fx, one(fx)).div(mix(float(3.2), FRAME.x, framed)), dy = min(fy, one(fy)).div(mix(float(2.6), FRAME.y, framed)), soft = max(fwidth(gx).div(mix(float(3.2), FRAME.x, framed)), fwidth(gy).div(mix(float(2.6), FRAME.y, framed))).mul(0.75).min(0.2), th = mix(float(0.013), FRAME.z, framed), rim = min(min(pu, one(pu)), min(pv, one(pv))), bar = max(smoothstep(th.add(soft), th.sub(soft).max(0), min(dx, dy)), smoothstep(th.mul(1.5).add(soft), th.mul(1.5).sub(soft).max(0), rim).mul(framed)).mul(mix(one(smoothstep(0.05, 0.2, soft)).mul(0.8).add(0.2), float(1), hole));
    const dots = smoothstep(0.34, 0.28, vec2(fx.sub(0.5), fy.sub(0.5)).length()), dice = wool(vec2(seed.mul(0.137), floor(p.x.mul(2)).add(floor(p.z.mul(2)).mul(3.1)).mul(one(framed)))), dice2 = fract(dice.mul(7.31)), view = normalize(positionWorld.sub(cameraPosition)), N = normalWorldGeometry.mul(faceDirection), R = reflect(view, N), edge = one(clamp(dot(view.negate(), N), 0, 1)).pow(3);
    const seen = mix(vec3(0.050, 0.060, 0.056), mix(vec3(0.30, 0.38, 0.44), vec3(0.16, 0.29, 0.48), smoothstep(0.1, 0.9, R.y)), smoothstep(-0.95, 0.25, R.y.add(dice.sub(0.5).mul(0.42)).add(pv.sub(0.5).mul(0.30).mul(framed)))).mul(lamp), lit = step(one(wear.z), dice2).mul(one(hole)).mul(one(step(0.4, abs(sunny)))), curtain = framed.mul(step(0.52, dice)).mul(one(max(max(paper, screen), hole))).mul(smoothstep(0.24, 0.20, min(pu, one(pu)))).mul(step(0.1, abs(th)).oneMinus());
    const inside = mix(base.mul(0.10).add(vec3(0.010, 0.012, 0.015)), vec3(0.34, 0.31, 0.26), curtain.mul(0.8)), pane = mix(mix(inside, vec3(0.62, 0.52, 0.34), paper), mix(vec3(0.02, 0.016, 0.012), vec3(0.008, 0.007, 0.006), hole), max(screen.mul(dots), hole)), barred = max(bar, screen.mul(one(dots))).mul(glass), clean = glass.mul(one(barred)).mul(one(max(paper, max(screen, hole))));
    const lampBars = bar.mul(light).mul(framed), dark = light.mul(framed).mul(step(0.62, dice2));
    c = mix(c, mix(pane, BARS.pow(vec3(1)).mul(0.9), barred), glass); c = mix(c, base.mul(0.22), light); c = mix(c, vec3(0.02), max(lampBars, dark).mul(0.9)); rough = mix(rough, float(0.16), clean); rough = mix(rough, float(0.6), light);
    let glow = seen.mul(edge.mul(0.75).add(0.42)).mul(clean).add(vec3(0.95, 0.52, 0.20).mul(lit).mul(clean).mul(pv.mul(0.5).add(0.45)).mul(0.62)).add(vec3(0.30, 0.22, 0.11).mul(paper).mul(glass).mul(one(barred)).mul(lit.mul(1.2).add(0.18))).add(base.mul(1.25).mul(light).mul(one(max(lampBars, dark))));
    glow = glow.add(base.mul(own).mul(stuff).mul(0.16));

    // ── soft shade: where little sky is seen it is dark, and darker still right in the corner ──
    const shut = smoothstep(-0.04, 0.42, sky); c = c.mul(mix(vec3(0.44, 0.42, 0.43), vec3(1), shut)); glow = glow.mul(mix(float(0.55), float(1), shut));
    c = snowed(c, smoothstep(0.18, 0.5, sky).mul(one(light)), 0.35, sunny);
    if (ruin) { const back = step(faceDirection, 0), char = clamp(soot.mul(wool(floor(vec2(u, v).mul(9))).mul(0.5).add(0.75)), 0, 1), dust = smoothstep(0.7, 1, gone); c = mix(c, vec3(0.013, 0.011, 0.010), char.mul(0.86)); c = mix(c, vec3(0.20, 0.17, 0.135).mul(cloud.r.add(0.5)), dust.mul(0.38)); c = mix(c, c.mul(0.30).add(vec3(0.010, 0.008, 0.006)), back.mul(one(dust))); glow = glow.mul(one(char)).mul(one(back)).mul(one(dust.mul(0.8))); }
    else { const black = smoothstep(float(1.30).sub(burnt.mul(1.05)), float(1.55).sub(burnt.mul(1.05)), cloud.r.mul(0.8).add(W.mul(0.35)).add(p.y.div(tall).mul(0.35))).mul(step(0.02, burnt)); c = mix(c, vec3(0.018, 0.015, 0.013), black.mul(0.82)); glow = glow.mul(one(black)); }
    const m = new THREE.MeshStandardNodeMaterial({ metalness: 0, side: THREE.DoubleSide }), tinge = (x) => mix(x, mix(vec3(0.25, 0.75, 0.35), vec3(0.85, 0.18, 0.12), step(1.5, ghost)), step(0.5, ghost).mul(0.6));
    m.colorNode = Fn(() => { if (!ruin) Discard(positionGeometry.y.sub(tall.mul(raised)).add(n(positionWorld.xz.mul(0.9)).a.sub(0.5).mul(0.35)).greaterThan(0).and(raised.lessThan(0.999))); return tinge(shade(c)); })(); m.emissiveNode = tinge(shade(glow)).mul(one(step(0.5, ghost).mul(0.5))); m.roughnessNode = rough; m.aoNode = smoothstep(-0.12, 0.42, sky).mul(0.72).add(0.28);
    if (normal) m.normalNode = normal; else if (ruin) m.normalNode = transformNormalToView(normalize(turned)).mul(faceDirection);
    if (ruin) m.positionNode = place; else { const flag = step(0.2, pan.w).mul(step(pan.w, 0.3)), t = U.time; m.positionNode = positionLocal.add(vec3(0, sin(t.mul(4.1).add(pan.x.mul(5))).mul(0.012), sin(t.mul(5.6).sub(pan.x.mul(7))).mul(0.05)).mul(flag).mul(pan.x)); }
    if (kindOf === 'see') { m.transparent = true; m.opacity = 0.62; m.depthWrite = false; } m.shadowSide = THREE.DoubleSide; return (made[name] = m);
  }
  let clear = null; const pane = () => { if (clear) return clear; const view = normalize(positionWorld.sub(cameraPosition)), shine = one(abs(dot(view, normalWorldGeometry)).min(1)).pow(3), m = clear = new THREE.MeshStandardNodeMaterial({ metalness: 0, roughness: 0.12, transparent: true, depthWrite: false, side: THREE.DoubleSide }), p = positionGeometry, nr = normalLocal, side = step(abs(nr.z), abs(nr.x)), g = vec2(mix(p.x, p.z, side).div(0.24), mix(p.y, p.z, step(0.8, nr.y)).div(0.24)), f = fract(g), d = min(min(f.x, one(f.x)), min(f.y, one(f.y))), w = max(fwidth(g.x), fwidth(g.y)).min(0.3), bar = smoothstep(w.add(0.035), 0.02, d).mul(one(smoothstep(0.15, 0.4, w)));
    m.colorNode = shade(mix(attribute('aPaint', 'vec4').rgb.pow(vec3(2.2)), vec3(0.55, 0.58, 0.56), bar)); m.opacityNode = max(shine.mul(0.55).add(0.22), bar.mul(0.85)).mul(step(p.y, tall.mul(raised).add(step(0.999, raised).mul(99)))); m.emissiveNode = shade(vec3(0.20, 0.27, 0.34).mul(shine.add(0.15)).mul(lamp).mul(0.6)); return m; };

  // ── the yard a building stands on: its paving, frayed at the edge, and the shade the building throws on the ground round it ──
  let plot = null; const ground = () => { if (plot) return plot; const at = attribute('aSpot', 'vec2'), reach = mine('reach', new THREE.Vector2(1, 1)), tint = uniform(new THREE.Color()).onObjectUpdate(({ object }) => object.userData.tint), LOOK = uniformArray(SKINS.slice(0, 16).map((q) => new THREE.Vector4(q[0], q[1], q[4], q[3])), 'vec4').element(int(floorRow.add(0.5))), q = vec2(at.x, at.y).mul(LOOK.x), layer = int(LOOK.z.add(0.5)), pic = texture(TEX.build, q).depth(layer).rgb.div(0.214), w = positionWorld.xz, d = max(abs(at.x).sub(reach.x), abs(at.y).sub(reach.y)), ragged = d.add(n(w.mul(0.37)).a.sub(0.5).mul(0.75)).add(n(w.mul(1.7)).g.sub(0.5).mul(0.16)), cover = smoothstep(0.16, -0.06, ragged).mul(mine('paved', 1)), sky = air(vec3(at.x, 0.10, at.y)).r, dim = one(smoothstep(0.10, 0.80, sky)), m = plot = new THREE.MeshStandardNodeMaterial({ metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const stone = tint.mul(mix(vec3(1), pic, LOOK.y)).mul(n(w.mul(0.13)).r.mul(0.5).add(0.72)).mul(mix(vec3(1), vec3(0.62, 0.56, 0.46), smoothstep(-0.35, 0.05, ragged))), shadow = dim.mul(0.62), alpha = max(cover, shadow), k = cover.div(max(alpha, 0.001)); m.colorNode = shade(snowed(mix(vec3(0.028, 0.024, 0.018), stone.mul(mix(float(1), float(0.42), dim)), k), smoothstep(0.35, 0.7, sky), 0.35, float(1))); m.opacityNode = alpha.mul(raised.mul(0.8).add(0.2)); m.roughnessNode = float(0.92); m.aoNode = clamp(sky.mul(1.1).add(0.1), 0, 1);
    if (Q.fine !== false && TEX.buildN) { const g = texture(TEX.buildN, q).depth(layer).rgb; m.normalNode = transformNormalToView(normalize(vec3(g.r.mul(2).sub(1).mul(0.8).mul(cover), 1, g.g.mul(2).sub(1).mul(-0.8).mul(cover)))); } return m; };
  /** high(x, y) = the height of the land; x, y = where the building stands. */
  function yardOf(e, q, x, y, base, high, paved = 1) {
    const over = 0.75, W = e.w + over * 2, D = e.d + over * 2, a = Math.max(2, Math.round(W / 0.5)), b = Math.max(2, Math.round(D / 0.5)), g = new THREE.PlaneGeometry(W, D, a, b).rotateX(-Math.PI / 2), pos = g.attributes.position, at = new Float32Array(pos.count * 2); for (let i = 0; i < pos.count; i++) { const u = pos.getX(i), v = pos.getZ(i); at[i * 2] = u; at[i * 2 + 1] = v; pos.setY(i, Math.max(high(x + u, y + v), 0) - base + 0.022); } g.setAttribute('aSpot', new THREE.BufferAttribute(at, 2)); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, ground()), [row, colour] = floorOf(q); m.receiveShadow = true; m.renderOrder = -1; m.userData = { floor: row, tint: new THREE.Color(colour), reach: new THREE.Vector2(e.w / 2 - 0.04, e.d / 2 - 0.04), paved, lo: e.lo, size: e.size, air: e.air, yard: true, raised: 1 }; return m;
  }

  let leaf = null; const leafy = () => { if (leaf) return leaf; const m = leaf = leafMaterial(C, { many: false, fill: 0.16 }), was = m.colorNode; m.colorNode = Fn(() => { Discard(raised.lessThan(0.999).and(positionGeometry.y.greaterThan(tall.mul(raised)))); return was; })(); return m; };
  const grown = (e) => { if (e.leaves === undefined) e.leaves = leavesOf(e.green); if (!e.leaves) return null; const m = new THREE.Mesh(e.leaves, leafy()); m.castShadow = Q.level === 'high'; m.receiveShadow = Q.fine !== false; return m; };
  const thing = (g, m, data) => { const q = new THREE.Mesh(g, m); q.castShadow = q.receiveShadow = true; q.userData = data; return q; }, facts = (e, q) => ({ lo: e.lo, size: e.size, air: e.air, wear: new THREE.Vector4(...YEARS(q)), floor: floorOf(q)[0], raised: 1, burnt: 0, ghost: 0, tall: e.tall + 0.25 });
  /** What the mason has built (order() of mason.js, and it must be ready), as something that can stand in a scene. */
  function stand(e, q) { const g = new THREE.Group(), data = facts(e, q); hold(e); if (e.solid) g.add(thing(e.solid, coat('plain'), data)); if (e.clear) { const m = new THREE.Mesh(e.clear, pane()); m.renderOrder = 2; m.userData = data; g.add(m); } const l = grown(e); if (l) { l.userData = data; g.add(l); } g.userData = { data, e, q, back: [e] }; return g; }
  /** The same building, broken; r = order({ ...q, broken: true }). hurt 0–1 = how many pieces have come off, fall = seconds since it came down, -1 = it stands. */
  function ruined(e, r, q, share = 0, since = -1) {
    const g = new THREE.Group(), data = Object.assign(facts(e, q), { hurt: share, fall: since, high: r.high }); hold(e); hold(r); g.add(thing(r.broken, coat('ruin'), data)); let glass = null; if (e.clear) { glass = new THREE.Mesh(e.clear, pane()); glass.renderOrder = 2; glass.userData = data; g.add(glass); }
    const herbs = grown(e); if (herbs) { herbs.userData = data; g.add(herbs); } const pile = thing(r.heap, coat('plain'), { wear: data.wear, floor: data.floor }); g.add(pile); const set = (h, f) => { data.hurt = h; data.fall = f; if (glass) glass.visible = h < 0.4 && f < 0; if (herbs) herbs.visible = f < 0.6; const k = Math.max(0, Math.min(1, (f - 0.5) / 0.9)); pile.visible = k > 0; pile.scale.set(0.7 + 0.3 * k, k * k * (3 - 2 * k) || 0.001, 0.7 + 0.3 * k); }; g.userData = { data, e, q, set, high: r.high, back: [e, r] }; set(share, since); return g;
  }
  function drop(g) { g.parent?.remove(g); g.traverse((m) => { if (m.userData.yard) m.geometry.dispose(); }); for (const e of g.userData.back || []) release(e); g.userData.back = []; }
  /** Puts every block under g into the surfaces that are switched on now. */
  const again = (g) => g.traverse((m) => { if (m.isMesh && m.geometry.attributes.aPaint && !m.material.transparent) m.material = coat(m.geometry.attributes.aChunk ? 'ruin' : 'plain'); });
  return { coat, stand, ruined, drop, again, yardOf, order };
}
