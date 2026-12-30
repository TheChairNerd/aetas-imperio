// The sea, the rivers and the lakes: waves that run at their true speed (waves.js), light that is swallowed on its way down, breakers that roll towards
// the shore, white lace behind them, and what stands on the shore mirrored in it. On strong devices the mirror is a real second look at the scene, from
// below, at a third of the size and only at what is tall enough to be seen in it (layer MIRROR); everywhere else the map of the woods answers for the trees.
import * as THREE from 'three/webgpu';
import { texture, positionWorld, cameraPosition, screenUV, transformNormalToView, vec2, vec3, float, int, mix, smoothstep, step, abs, max, min, clamp, floor, fract, exp, sin, mod, normalize, reflect } from 'three/tsl';
import { T, abyss } from '../sim/map.js';
import { TEX } from './textures.js';
import { plainly, tone } from './plain.js';
import { waveFilm, FILM, LOOP } from './waves.js';
export const WATER = -0.2, MIRROR = 1;
/** The colour of the water: near the shore, far out, and how far one looks into it. */
const KINDS = { '': [[0.050, 0.190, 0.185], [0.006, 0.048, 0.086], 1], south: [[0.045, 0.245, 0.235], [0.004, 0.058, 0.118], 1.2], desert: [[0.060, 0.215, 0.180], [0.006, 0.060, 0.090], 1.05], jungle: [[0.050, 0.225, 0.190], [0.005, 0.052, 0.090], 1.05], tropic: [[0.055, 0.360, 0.330], [0.004, 0.090, 0.165], 1.55], steppe: [[0.060, 0.150, 0.130], [0.010, 0.045, 0.062], 0.9], marsh: [[0.050, 0.070, 0.036], [0.012, 0.024, 0.016], 0.7], north: [[0.036, 0.110, 0.118], [0.005, 0.030, 0.050], 0.85] };
/** Over very deep water: how much of the colour of the open sea is left. */
const ABYSS = [0.20, 0.27, 0.40];
export const kindOf = (air) => KINDS[air] || KINDS[''];

/** For every tile: how far out it lies (in tiles), and whether that is open water or only a river. */
export function coastOf(S) {
  const N = S.N, d = new Float32Array(N * N), px = new Uint16Array(N * N * 2), D = 1.4142, half = THREE.DataUtils.toHalfFloat; let any = false; const tex = new THREE.DataTexture(px, N, N, THREE.RGFormat, THREE.HalfFloatType); tex.magFilter = tex.minFilter = THREE.LinearFilter;
  function redo() {
    any = false; for (let i = 0; i < N * N; i++) { const t = S.terrain[i]; d[i] = t === T.RIVER || abyss(t) || t === T.FORD || t === T.REEDS ? 99 : 0; if (d[i]) any = true; } const at = (a, x, y) => a[Math.min(N - 1, Math.max(0, y)) * N + Math.min(N - 1, Math.max(0, x))];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = y * N + x; if (d[k]) d[k] = Math.min(d[k], x ? d[k - 1] + 1 : 99, y ? d[k - N] + 1 : 99, x && y ? d[k - N - 1] + D : 99, x < N - 1 && y ? d[k - N + 1] + D : 99); }
    for (let y = N - 1; y >= 0; y--) for (let x = N - 1; x >= 0; x--) { const k = y * N + x; if (d[k]) d[k] = Math.min(d[k], x < N - 1 ? d[k + 1] + 1 : 99, y < N - 1 ? d[k + N] + 1 : 99, x < N - 1 && y < N - 1 ? d[k + N + 1] + D : 99, x && y < N - 1 ? d[k + N - 1] + D : 99); }
    let a = Float32Array.from(d, (v) => Math.min(v, 14)), wide = a.slice(); const R = 7, pass = (src, f) => { for (const [i, j] of [[1, 0], [0, 1]]) { const o = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) o[y * N + x] = f(src, x, y, i, j); src = o; } return src; };
    a = pass(a, (s, x, y, i, j) => (at(s, x - i, y - j) + 2 * at(s, x, y) + at(s, x + i, y + j)) / 4); wide = pass(wide, (s, x, y, i, j) => { let m = 0; for (let r = -R; r <= R; r++) m = Math.max(m, at(s, x + i * r, y + j * r)); return m; }); wide = pass(wide, (s, x, y, i, j) => { let m = 0; for (let r = -3; r <= 3; r++) m += at(s, x + i * r, y + j * r); return m / 7; });
    for (let i = 0; i < N * N; i++) { px[i * 2] = half(a[i]); px[i * 2 + 1] = half(Math.min(1, Math.max(0, (wide[i] - 2) / 3))); } tex.needsUpdate = true;
  } redo(); return { tex, redo, get any() { return any; } };
}

/** Light on the floor of shallow water, and the light that is lost on the way there and back. c: the colour of the bed. */
export function sunken(c, C, air, fine) {
  const { U } = C, p = positionWorld.xz, d = float(WATER).sub(positionWorld.y).max(0), [near, , clear] = kindOf(air), t = U.time, net = (q) => texture(TEX.sea, q).b, a = net(p.mul(0.34).add(vec2(t.mul(0.021), t.mul(0.013)))), light = fine ? min(a, net(vec2(p.y, p.x).mul(0.29).add(vec2(t.mul(-0.017), t.mul(0.019))))) : a.mul(0.5), wet = smoothstep(0.01, 0.10, d);
  const lost = exp(d.mul(vec3(4.4, 1.25, 1.5)).mul(-1 / clear)), glow = vec3(...near).mul(lost.oneMinus()).mul(1.1); return vec3(c).mul(light.mul(U.ice.oneMinus()).mul(wet).mul(smoothstep(0.75, 0.25, d)).mul(fine ? 2.6 : 1.8).add(1)).mul(lost).add(glow.mul(0.6));
}

export function createWater(group, { S, C, Q, N, W, high, wild, ground, coast }) {
  const { U, n, shade, veil } = C, low = Q.level === 'low', real = Q.level === 'high', geo = new THREE.PlaneGeometry(N, N).rotateX(-Math.PI / 2).translate(N / 2, WATER, N / 2), m = new THREE.MeshLambertNodeMaterial({ transparent: true, depthWrite: false /* so that a submarine below it can still be drawn, pale, by those who may see it */ }), p = positionWorld.xz, t = U.time, air = S.air || '', [nearC, farC, clear] = kindOf(air);
  const film = waveFilm(low ? 64 : 128), sea = texture(coast.tex, p.div(N)), far = sea.r, open = sea.g, w = texture(wild, p.div(N)), still = smoothstep(0.2, 0.7, w.b), mid = n(p.mul(0.17));
  /** One look at the film: r g = slope, b = height, a = sharp crests; between two pictures it is the mean of both. */
  const roll = (q, speed, off) => { const f = t.mul(speed * FILM / LOOP).add(off), i = floor(f), a = int(mod(i, FILM)), b = int(mod(i.add(1), FILM)); return mix(texture(film, q).depth(a), texture(film, q).depth(b), fract(f)); };
  const turn = (q, c, s) => vec2(q.x.mul(c).sub(q.y.mul(s)), q.x.mul(s).add(q.y.mul(c))), c1 = Math.cos(0.42), s1 = Math.sin(0.42), A = roll(p.div(7.3), 1, 0), B = low ? A : roll(turn(p, c1, s1).div(2.9), 1.6, 7.3), sa = A.rg.sub(0.5).mul(7), sb = turn(B.rg.sub(0.5).mul(7), c1, -s1), gust = smoothstep(0.30, 0.70, n(p.mul(0.021).add(vec2(t.mul(0.004), t.mul(0.003)))).r).mul(0.75).add(0.55);
  const calm = mix(float(0.42), float(1), open).mul(still.mul(0.75).oneMinus()).mul(gust), slope = sa.mul(0.075).add(sb.mul(low ? 0 : 0.062)).mul(calm);
  // How deep it is here, and how far out: the bed falls away only close to the shore, the colour goes on falling.
  const swash = sin(t.mul(0.75).add(n(p.mul(0.045)).r.mul(14))).mul(0.018).mul(open), deep = float(WATER).add(swash).sub(texture(high, p.add(0.5).div(W)).r), out = smoothstep(0.6, 8.5, far.add(mid.a.sub(0.5).mul(1.6))), body = deep.max(0).mul(0.9).add(far.sub(1.4).max(0).mul(0.10)), solid = exp(body.mul(-2.5 / clear)).oneMinus();
  const look = cameraPosition.sub(positionWorld).normalize(), nor = vec3(slope.x.negate(), 1, slope.y.negate()).normalize();
  // Breakers: long crests that come in, steep and dark in front, white behind; they start where the ground rises and are never the same length twice.
  const wave = fract(far.mul(0.56).add(t.mul(0.115)).add(n(p.mul(0.034)).r.mul(3.2))), row = smoothstep(0.38, 0.60, n(p.mul(0.052).add(vec2(t.mul(0.004), 0))).a), zone = smoothstep(3.6, 1.0, far).mul(smoothstep(0.02, 0.12, deep)).mul(smoothstep(2.6, 1.1, deep)).mul(open).mul(row), crest = exp(wave.mul(-5.2)).mul(zone), front = smoothstep(0.84, 1.0, wave).mul(zone);
  const drift = slope.mul(0.22), lace = texture(TEX.sea, p.mul(0.30).add(Q.flat ? 0 : drift).add(vec2(t.mul(0.006), t.mul(0.004)))), small = low ? lace : texture(TEX.sea, turn(p, 0.6, 0.8).mul(0.83).add(drift).sub(vec2(t.mul(0.009), 0))), froth = lace.r.mul(0.62).add(small.r.mul(0.48));
  const edge = smoothstep(0.075, 0.0, abs(deep.sub(0.012))).mul(mix(float(0.42), float(0.95), open)), caps = smoothstep(0.55, 1.0, A.a.add(B.a.mul(0.6))).mul(smoothstep(0.55, 0.95, open)).mul(smoothstep(1.02, 1.25, gust)).mul(0.5), much = clamp(crest.mul(1.05).add(edge.mul(0.62)).add(caps.mul(0.6)), 0, 1).mul(still.oneMinus()), foam = smoothstep(float(0.98).sub(much.mul(0.86)), float(1.42).sub(much.mul(0.80)), froth.add(small.g.mul(0.18))).mul(smoothstep(0.0, 0.05, much));
  // What it sends back: the sky with its clouds, the sun broken into glints, and whatever stands on the far shore.
  const back = reflect(look.negate(), vec3(slope.x.mul(-1.5), 1, slope.y.mul(-1.5)).normalize()), up = back.y.max(0.08), cloud = smoothstep(0.36, 0.80, n(p.mul(0.012).add(back.xz.div(up).mul(0.045)).add(vec2(t.mul(0.0018), 0))).r), air2 = mix(U.sky.mul(vec3(1.25, 1.42, 1.62)), U.sky.mul(vec3(0.42, 0.78, 1.42)), smoothstep(0.15, 0.95, up)), sky = mix(air2, U.sky.mul(vec3(1.40, 1.50, 1.62)).add(U.sun.mul(0.30)), cloud.mul(0.55));
  let glass = sky, mirror = null; if (real) { mirror = new THREE.RenderTarget(8, 8, { type: THREE.HalfFloatType, samples: 0 }); const seen = texture(mirror.texture, vec2(screenUV.x.oneMinus(), screenUV.y).add(vec2(slope.x.sub(slope.y).mul(0.10), slope.x.add(slope.y).mul(0.16)))); glass = mix(sky, seen.rgb.div(seen.a.max(0.05)), seen.a.min(1)); }
  else { const way = normalize(look.xz).negate(), q = (k) => p.add(way.mul(k)).add(slope.mul(3)).div(N), trees = max(texture(wild, q(1.1)).r, texture(wild, q(2.2)).r), rock = texture(ground, q(0.9)).g; glass = mix(mix(sky, U.sky.mul(vec3(0.16, 0.24, 0.10)), smoothstep(0.25, 0.75, trees).mul(0.9)), U.sky.mul(vec3(0.55, 0.52, 0.46)), smoothstep(0.4, 0.8, rock).mul(0.8)); }
  const face = clamp(look.dot(nor), 0, 1), fresnel = mix(float(0.115), float(1), face.oneMinus().pow(4)).mul(mix(float(1), float(0.72), still)), sunny = normalize(vec3(-0.62, 0.62, -0.18)), h = normalize(look.add(sunny)), wide = vec3(slope.x.mul(-1.9), 1, slope.y.mul(-1.9)).normalize(), tiny = low ? A.b : roll(turn(p, 0.35, -0.94).div(1.15), 2.3, 3.1).b, spark = wide.dot(h).max(0).pow(520).mul(smoothstep(0.62, 0.86, tiny)).mul(smoothstep(0.46, 0.68, n(p.mul(0.047).add(vec2(t.mul(0.003), t.mul(-0.002)))).a)).mul(3.2).add(wide.dot(h).max(0).pow(36).mul(0.05));
  // Ice over all of it, when the winter is long enough.
  const cracks = smoothstep(0.10, 0.0, n(p.mul(0.055)).b).mul(0.8).add(smoothstep(0.07, 0.0, n(p.mul(0.13)).b).mul(0.4)), frozen = mix(vec3(0.36, 0.50, 0.58), vec3(0.72, 0.80, 0.86), smoothstep(0.35, 0.7, mid.a)).add(cracks.mul(0.2)), ice = U.ice, set = smoothstep(ice.oneMinus().sub(0.12), ice.oneMinus().add(0.12), mid.r.mul(0.7).add(0.15)).mul(smoothstep(0.0, 0.1, ice));
  const lift = A.b.sub(0.5).mul(1.2).add(B.b.sub(0.5).mul(0.7)).mul(calm), sheer = smoothstep(1.35, 4.0, deep), blue = mix(mix(vec3(...nearC), vec3(...farC), max(out, smoothstep(0.95, 2.2, deep))), vec3(...farC).mul(vec3(...ABYSS)), sheer).mul(lift.mul(0.55).add(1)).add(vec3(...nearC).mul(front.mul(0.30).add(lift.max(0).mul(0.22).mul(open)))), pond = mix(blue, vec3(0.030, 0.040, 0.016), still.mul(0.8)), white = mix(vec3(0.74, 0.80, 0.82), vec3(1.0, 1.0, 0.99), smoothstep(0.35, 0.95, froth));
  // Everything is laid over the bed in one go: colour and white take the sun and the shadows of the match, the mirror adds its own light.
  const thin = fresnel.mul(foam.oneMinus()).mul(set.oneMinus()), veiled = veil(), cover = max(mix(mix(solid.mul(0.96), still.mul(0.4).add(0.45), still), float(1), foam.mul(0.92)), 0), alpha = mix(cover.add(cover.oneMinus().mul(thin)), float(0.97), set).mul(smoothstep(-0.012, 0.022, deep)).clamp(0, 1), paint = mix(pond, white, foam.mul(0.92));
  m.colorNode = shade(mix(paint.mul(cover.div(cover.add(cover.oneMinus().mul(thin)).max(0.05))).mul(thin.oneMinus()), frozen, set)); m.normalNode = transformNormalToView(mix(nor, vec3(cracks.mul(0.05), 1, 0), set)).normalize(); m.opacityNode = alpha;
  m.emissiveNode = glass.add(U.sun.mul(spark).mul(6)).mul(thin).div(cover.add(cover.oneMinus().mul(thin)).max(0.05)).mul(smoothstep(0.3, 0.95, veiled));
  // For weak machines: one film of waves, one look at the lace, and the sky.
  if (Q.least) {
    const dp = float(WATER).sub(texture(high, p.add(0.5).div(W)).r), full = exp(dp.max(0).mul(0.9).add(far.sub(1.4).max(0).mul(0.10)).mul(-2.5 / clear)).oneMinus(), run = fract(far.mul(0.56).add(t.mul(0.115)).add(sin(p.x.mul(0.37).add(p.y.mul(0.23))).mul(0.35))), foamy = clamp(exp(run.mul(-5.2)).mul(smoothstep(3.6, 1.0, far)).mul(smoothstep(0.02, 0.12, dp)).mul(smoothstep(2.6, 1.1, dp)).mul(open).add(smoothstep(0.09, 0.0, abs(dp.sub(0.012))).mul(0.55)), 0, 1).mul(still.oneMinus()), fleck = smoothstep(float(0.98).sub(foamy.mul(0.86)), float(1.42).sub(foamy.mul(0.80)), lace.r.mul(1.1)).mul(smoothstep(0.0, 0.05, foamy)), frost = smoothstep(0.35, 0.8, ice);
    const own = slope.mul(1.15), up2 = look.dot(vec3(own.x.negate(), 1, own.y.negate()).normalize()).clamp(0, 1), gl = mix(float(0.115), float(1), up2.oneMinus().pow(4)).mul(fleck.oneMinus()).mul(frost.oneMinus()), body2 = mix(mix(mix(vec3(...nearC), vec3(...farC), max(smoothstep(0.6, 8.5, far), smoothstep(0.95, 2.2, dp))), vec3(...farC).mul(vec3(...ABYSS)), smoothstep(1.35, 4.0, dp)).mul(sa.x.add(sa.y).mul(0.10).add(1)), vec3(0.030, 0.040, 0.016), still.mul(0.8)), cov = mix(mix(full.mul(0.96), still.mul(0.4).add(0.45), still), float(1), fleck.mul(0.92));
    m.colorNode = shade(mix(mix(body2, vec3(0.9, 0.92, 0.93), fleck.mul(0.92)), vec3(0.58, 0.68, 0.75), frost)); m.normalNode = null; m.opacityNode = mix(cov.add(cov.oneMinus().mul(gl)), float(0.97), frost).mul(smoothstep(-0.012, 0.022, dp)).clamp(0, 1); m.emissiveNode = mix(U.sky.mul(vec3(1.25, 1.42, 1.62)), U.sky.mul(vec3(0.42, 0.78, 1.42)), smoothstep(0.35, 0.95, up2)).mul(gl).mul(smoothstep(0.3, 0.95, veiled));
  }
  // Without shading: how deep it is gives the colour, and a white line comes and goes along the shore.
  if (Q.flat) {
    const dp = float(WATER).sub(texture(high, p.add(0.5).div(W)).r), beat = sin(t.mul(0.9).add(p.x.mul(0.37)).add(p.y.mul(0.23))).mul(0.5).add(0.5), foamy = smoothstep(beat.mul(0.045).add(0.045), 0.01, abs(dp.sub(0.02))).mul(smoothstep(0.18, 0.62, lace.r)).mul(0.72), frost = smoothstep(0.35, 0.8, ice), base = mix(vec3(...nearC), vec3(...farC), smoothstep(0.1, 1.5, dp)).mul(lace.r.mul(0.35).add(0.9));
    m.colorNode = shade(mix(mix(base, vec3(0.9, 0.92, 0.93), foamy), vec3(0.58, 0.68, 0.75), frost), false, true); m.opacityNode = mix(max(smoothstep(-0.1, 1.0, dp).mul(0.62).add(0.36), foamy), float(0.97), frost).mul(smoothstep(-0.012, 0.022, dp)); m.emissiveNode = shade(U.sky.mul(vec3(0.05, 0.09, 0.15)).mul(frost.oneMinus()), false, true);
  }
  // The plain picture: three blues, for where one can wade, where boats go, and where submarines can dive.
  if (Q.plain) {
    const dp = float(WATER).sub(texture(high, p.add(0.5).div(W)).r), marshy = texture(wild, p.div(N)).b, c = mix(mix(mix(tone('shallow'), tone('water'), step(0.30, dp)), tone('deep'), step(1.5, dp)), tone('reeds'), step(0.30, marshy)); plainly(C, m, mix(c, tone('ice'), step(0.5, ice)), null, false); m.transparent = false; m.opacityNode = null; m.alphaTest = 0; m.depthWrite = true;
  }
  const mesh = new THREE.Mesh(geo, m); mesh.name = 'water'; mesh.receiveShadow = true; mesh.renderOrder = 1; group.add(mesh); mesh.visible = coast.any;
  // ── the second look, from below ──
  const eye2 = new THREE.PerspectiveCamera(), clear0 = new THREE.Color(), size = new THREE.Vector2(), plane = new THREE.Plane(), clip = new THREE.Vector4(), q4 = new THREE.Vector4(), ahead = new THREE.Vector3(); eye2.layers.set(MIRROR); let turn2 = 0;
  return {
    mesh, coast, redo() { coast.redo(); mesh.visible = coast.any; },
    /** Looks at the scene as the water sees it. Before the picture itself is drawn; when the device is short of breath, only every second time. */
    mirror(renderer, scene, camera, sun, skip = false) {
      if (!mirror || !mesh.visible || skip) return; renderer.getDrawingBufferSize(size); const w2 = Math.max(8, Math.round(size.x * 0.36)), h2 = Math.max(8, Math.round(size.y * 0.36)); if (mirror.width !== w2 || mirror.height !== h2) mirror.setSize(w2, h2);
      const under = (v) => { v.y = 2 * WATER - v.y; return v; }; ahead.set(0, 0, -1).applyQuaternion(camera.quaternion).add(camera.position); eye2.coordinateSystem = camera.coordinateSystem; under(eye2.position.copy(camera.position)); eye2.up.set(0, 1, 0).applyQuaternion(camera.quaternion); eye2.up.y *= -1; eye2.lookAt(under(ahead)); eye2.near = camera.near; eye2.far = camera.far; eye2.updateMatrixWorld(); eye2.matrixWorldInverse.copy(eye2.matrixWorld).invert(); const P = eye2.projectionMatrix.copy(camera.projectionMatrix), e = P.elements; e[8] *= -1;
      // Nothing below the water may stand before what is above it: the near plane lies in the water (E. Lengyel, oblique view frustums).
      plane.set(ahead.set(0, 1, 0), -WATER + 0.02).applyMatrix4(eye2.matrixWorldInverse); clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant); q4.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); clip.multiplyScalar(1 / clip.dot(q4)); e[2] = clip.x; e[6] = clip.y; e[10] = renderer.coordinateSystem === THREE.WebGPUCoordinateSystem ? clip.z : clip.z + 1; e[14] = clip.w; eye2.projectionMatrixInverse.copy(P).invert();
      const back0 = scene.background, target = renderer.getRenderTarget(), alpha0 = renderer.getClearAlpha(), auto = sun.shadow.autoUpdate; renderer.getClearColor(clear0); scene.background = null; renderer.setClearColor(0, 0); sun.shadow.autoUpdate = false; renderer.setRenderTarget(mirror); renderer.render(scene, eye2); renderer.setRenderTarget(target); renderer.setClearColor(clear0, alpha0); sun.shadow.autoUpdate = auto; scene.background = back0;
    },
    dispose() { coast.tex.dispose(); mirror?.dispose(); },
  };
}
