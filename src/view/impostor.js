// Pictures that stand in for bodies: a model photographed from the directions it can be seen from, and drawn as one flat square that still takes light, season and shadow.
import * as THREE from 'three/webgpu';
import { Fn, If, Discard, attribute, texture, uv, uniform, positionLocal, positionWorld, normalWorldGeometry, cameraPosition, transformNormalToView, vec2, vec3, vec4, float, mix, smoothstep, step, sin, cos, abs, min, max, sign, clamp, floor, fract, sqrt, dot, normalize, varying, select } from 'three/tsl';
import { TEX } from './textures.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), FINE = 4;
/** The match looks at the land from here, always; the sun never moves either. */
export const LOOK = V(Math.SQRT1_2 * Math.cos(0.78), Math.sin(0.78), Math.SQRT1_2 * Math.cos(0.78)), SUNWARD = V(-0.55, 0.78, 0.36).normalize();
export const basis = (d) => { const right = Math.abs(d.y) > 0.9999 ? V(1, 0, 0) : V().crossVectors(UP, d).normalize(); return { d, right, up: V().crossVectors(d, right).normalize() }; };
// A direction folded into a square and back. Whole sphere for normals, upper half for places to look from.
const packNormal = (n) => { const p = n.div(abs(n.x).add(abs(n.y)).add(abs(n.z))), q = select(p.y.greaterThanEqual(0), p.xz, vec2(float(1).sub(abs(p.z)).mul(select(p.x.greaterThanEqual(0), 1, -1)), float(1).sub(abs(p.x)).mul(select(p.z.greaterThanEqual(0), 1, -1)))); return q.mul(0.5).add(0.5); };
const openNormal = (e) => { const q = e.mul(2).sub(1), y = float(1).sub(abs(q.x)).sub(abs(q.y)), t = max(y.negate(), 0); return normalize(vec3(q.x.sub(select(q.x.greaterThanEqual(0), t, t.negate())), y, q.y.sub(select(q.y.greaterThanEqual(0), t, t.negate())))); };
export const hemiDir = (x, y) => { const a = (x + y) / 2, b = (x - y) / 2; return V(a, 1 - Math.abs(a) - Math.abs(b), b).normalize(); };

/** What a plant shows to the camera: colour, how solid, and what it is made of (0 bark, a half leafy heart, 1 leaf). */
const leafPaint = () => { const leaf = attribute('aLeaf', 'vec4'), base = attribute('color', 'vec3'), card = step(0.5, leaf.y), pic = texture(TEX.plants, uv()); return { rgb: mix(base, pic.rgb.mul(base), card), a: mix(float(1), pic.a, card), kind: max(card, step(0.5, leaf.w).mul(step(leaf.w, 1.5)).mul(0.5)) }; };

/**
 * Photographs models into one sheet. shots: [{ geometry, turn, at: middle of the model, d: seen from, w, h: half its width and height, deep }].
 * Two pictures: colour with cut-out, and direction, depth and stuff.
 */
export function photograph(renderer, shots, cell, paint = leafPaint) {
  const cols = Math.ceil(Math.sqrt(shots.length)), rows = Math.ceil(shots.length / cols), sheet = () => { const t = new THREE.RenderTarget(cols * cell, rows * cell, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 4 }); t.texture.colorSpace = THREE.NoColorSpace; return t; };
  const rough = () => { const t = new THREE.RenderTarget(cell * FINE, cell * FINE, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }); return t; }, bigA = rough(), bigB = rough(), A = sheet(), B = sheet();
  const p = paint(), mid = uniform(V(0, 0, 0)), dir = uniform(V(0, 1, 0)), deep = uniform(1), make = (out) => { const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }); m.fragmentNode = Fn(() => { Discard(p.a.lessThan(0.42)); return out; })(); return m; };
  const matA = make(vec4(sqrt(clamp(p.rgb, 0, 1)), 1)), matB = make(vec4(packNormal(normalize(normalWorldGeometry)), dot(positionWorld.sub(mid), dir).div(deep).mul(0.5).add(0.5), p.kind)), scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(), mesh = new THREE.Mesh(shots[0].geometry, matA); mesh.frustumCulled = false; scene.add(mesh); cam.matrixAutoUpdate = false;
  // Smaller copies keep their colour to the very edge, so nothing dark creeps in from outside.
  const shrink = (from) => { const m = new THREE.MeshBasicNodeMaterial({ depthTest: false, depthWrite: false }); m.fragmentNode = Fn(() => { const k = Math.log2(FINE), c = texture(from.texture, uv()).level(k).toVar(), a = texture(bigA.texture, uv()).level(k).a.toVar(), solid = a.toVar(); for (const l of [k + 1, k + 3, k + 5]) If(a.lessThan(0.02), () => { c.assign(texture(from.texture, uv()).level(l)); a.assign(texture(bigA.texture, uv()).level(l).a); }); c.assign(c.div(max(a, 0.004))); return from === bigA ? vec4(c.rgb, solid) : c; })(); return new THREE.QuadMesh(m); };
  const quadA = shrink(bigA), quadB = shrink(bigB), was = { target: renderer.getRenderTarget(), clear: renderer.autoClear, color: renderer.getClearColor(new THREE.Color()), alpha: renderer.getClearAlpha() }; renderer.setClearColor(0x000000, 0);
  shots.forEach((s, i) => {
    const { d, right, up } = basis(s.d), e = V().copy(s.at).addScaledVector(d, 20); mesh.geometry = s.geometry; mesh.rotation.y = s.turn || 0; mesh.updateMatrixWorld(true); cam.left = -s.w; cam.right = s.w; cam.top = s.h; cam.bottom = -s.h; cam.near = 1; cam.far = 60; cam.updateProjectionMatrix(); cam.matrix.makeBasis(right, up, d).setPosition(e); cam.matrixWorld.copy(cam.matrix); cam.matrixWorldInverse.copy(cam.matrix).invert(); mid.value.copy(s.at); dir.value.copy(d); deep.value = s.deep;
    renderer.autoClear = true; mesh.material = matA; renderer.setRenderTarget(bigA); renderer.render(scene, cam); mesh.material = matB; renderer.setRenderTarget(bigB); renderer.render(scene, cam);
    renderer.autoClear = i === 0; for (const [quad, to] of [[quadA, A], [quadB, B]]) { to.viewport.set((i % cols) * cell, Math.floor(i / cols) * cell, cell, cell); to.scissorTest = false; renderer.setRenderTarget(to); quad.render(renderer); }
  });
  renderer.setRenderTarget(was.target); renderer.autoClear = was.clear; renderer.setClearColor(was.color, was.alpha); for (const t of [bigA, bigB]) t.dispose(); for (const m of [matA, matB, quadA.material, quadB.material]) m.dispose();
  const px = cols * cell * rows * cell; return { A: A.texture, B: B.texture, cols, rows, cell, bytes: px * 4 * 2 * 4 / 3, spot: (i) => [(i % cols) / cols, Math.floor(i / cols) / rows], dispose() { A.dispose(); B.dispose(); } };
}

/** Half width, half height and middle of a model that may be turned any way. */
export function reach(geometry, d) { const p = geometry.attributes.position; let r = 0, lo = 1e9, hi = -1e9; for (let i = 0; i < p.count; i++) { r = Math.max(r, Math.hypot(p.getX(i), p.getZ(i))); lo = Math.min(lo, p.getY(i)); hi = Math.max(hi, p.getY(i)); } const at = V(0, (lo + hi) / 2, 0), { right, up } = basis(d); let w = 0, h = 0, deep = 0; const v = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).sub(at); const q = Math.hypot(v.x, v.z); w = Math.max(w, q); h = Math.max(h, Math.abs(v.y * up.y) + q * Math.hypot(up.x, up.z)); deep = Math.max(deep, v.length()); } return { at, w: w * 1.02, h: h * 1.02, deep, ball: deep * 1.02 }; }

/** The season paints the pictures just as it paints the leaves: see leafMaterial. */
function seasonal(C, rgb, kind, normal, id, sheds, at, fill = 0.09) {
  const { U, n, shade, snowed } = C, card = smoothstep(0.62, 0.86, kind), leafy = smoothstep(0.15, 0.4, kind).mul(card.oneMinus()), lum = rgb.dot(vec3(0.35, 0.55, 0.10)), hue = mix(vec3(0.80, 0.94, 0.78), vec3(1.22, 1.08, 0.86), id), turn = mix(vec3(0.95, 0.40, 0.07), mix(vec3(0.80, 0.17, 0.05), vec3(1.05, 0.72, 0.13), id), smoothstep(0.35, 0.8, id)), late = clamp(U.autumn.mul(1.6).sub(id.mul(0.55)), 0, 1).mul(sheds), grain = n(at.xz.mul(0.9).add(at.y.mul(0.7)));
  const green = rgb.mul(hue).mul(1.22), gold = turn.mul(lum).mul(2.9), heart = mix(rgb.mul(hue), turn.mul(0.30).mul(rgb.g.mul(2)), late).mul(grain.a.mul(0.9).add(0.5)), hard = rgb.mul(grain.g.mul(0.8).add(0.55)), all = mix(mix(hard, heart, leafy), mix(green, gold, late), card);
  return { all, card, leafy, lit: snowed(all, mix(float(0.9), float(0.72), card), 0.4, normal.y), gap: grain.r.mul(0.5).add(n(at.xy.mul(1.7)).g.mul(0.5)) };
}

/** The same chance number the card gives to plant i of a crowd: see leafMaterial. */
export const chance = (i) => { const u = (Math.imul((i + 17) >>> 0, 747796405) + 2891336453) >>> 0, w = Math.imul(((u >>> ((u >>> 28) + 4)) ^ u) >>> 0, 277803737) >>> 0; return (((w >>> 22) ^ w) >>> 0) / 4294967296; };

/** One flat square for each plant, standing in the world exactly as the match looks at it: no turning towards the eye, no jumps, one look-up. The square that throws its shadow faces the sun. */
export function standingMaterial(C, set) {
  const { U, shade } = C, mat = new THREE.MeshStandardNodeMaterial({ roughness: 0.8, alphaTest: 0.40, shadowSide: THREE.DoubleSide }), to = attribute('aTo', 'vec4'), who = attribute('aWho', 'vec4'), a = texture(set.A, uv()), b = texture(set.B, uv());
  const wind = sin(U.time.mul(1.3).add(who.w.mul(0.05))).mul(0.026).add(sin(U.time.mul(3.1).add(who.w.mul(0.13))).mul(0.014)).mul(to.w); mat.positionNode = vec3(positionLocal.x.add(wind), positionLocal.y, positionLocal.z.add(wind.mul(0.6)));
  const normal = openNormal(b.xy), at = positionWorld.add(vec3(LOOK.x, LOOK.y, LOOK.z).mul(b.z.mul(2).sub(1).mul(who.z))), s = seasonal(C, a.rgb.mul(a.rgb), b.w, normal, who.x, who.y, at);
  const sun = attribute('aSunUv', 'vec2'), falls = (kind, gap) => { const bare = U.bare.mul(who.y).mul(smoothstep(0.15, 0.4, kind)); return step(gap, bare.mul(0.62).add(bare.mul(who.x).mul(0.12)).sub(0.001)).mul(step(0.01, bare)).oneMinus().mul(who.y.mul(step(0.01, U.bare)).mul(step(kind, 0.15)).oneMinus()); };
  mat.colorNode = vec4(shade(s.lit), 1); mat.opacityNode = a.a.mul(falls(b.w, s.gap)); mat.normalNode = transformNormalToView(normal); mat.emissiveNode = shade(s.all).mul(s.leafy).mul(U.snow.mul(0.7).oneMinus()).mul(0.09); mat.receivedShadowPositionNode = at; mat.castShadowPositionNode = to.xyz; mat.maskShadowNode = texture(set.A, sun).a.mul(falls(texture(set.B, sun).w, C.n(sun.mul(23)).g)).greaterThan(0.4); return mat;
}
/** plants: [{ x, y, z, w, h, id, sheds, look: {at,w,h,deep}, sun: {at,w,h}, cell, sunCell }] become one body: two triangles each. */
export function standing(set, plants) {
  const n = plants.length, P = new Float32Array(n * 12), T = new Float32Array(n * 16), W = new Float32Array(n * 16), A = new Float32Array(n * 8), S = new Float32Array(n * 8), I = new Uint32Array(n * 6), eye = basis(LOOK), sun = basis(SUNWARD), Q = [[-1, -1], [1, -1], [1, 1], [-1, 1]], pad = 0.5 / set.cell;
  plants.forEach((p, i) => { const [u0, v0] = set.spot(p.cell), [a0, b0] = set.spot(p.sunCell), wave = p.x * 12.9 + p.z * 7.3; Q.forEach(([a, b], k) => { const j = i * 4 + k, put = (to, o, f, r, more) => { for (let c = 0; c < 3; c++) { const l = r.at.getComponent(c) + f.right.getComponent(c) * a * r.w + f.up.getComponent(c) * b * r.h; to[o + c] = (c === 0 ? p.x : c === 1 ? p.y : p.z) + l * (c === 1 ? p.h : p.w); } if (more != null) to[o + 3] = more; }; put(P, j * 3, eye, p.look); put(T, j * 4, sun, p.sun, b > 0 ? 1 : 0.1); W.set([p.id, p.sheds, p.look.deep * p.w, wave], j * 4); const u = pad + (1 - 2 * pad) * (a + 1) / 2, v = pad + (1 - 2 * pad) * (1 - b) / 2; A[j * 2] = u0 + u / set.cols; A[j * 2 + 1] = v0 + v / set.rows; S[j * 2] = a0 + u / set.cols; S[j * 2 + 1] = b0 + v / set.rows; }); I.set([0, 1, 2, 0, 2, 3].map((k) => i * 4 + k), i * 6); });
  const g = new THREE.BufferGeometry(); for (const [name, a, k] of [['position', P, 3], ['aTo', T, 4], ['aWho', W, 4], ['uv', A, 2], ['aSunUv', S, 2]]) g.setAttribute(name, new THREE.BufferAttribute(a, k)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere(); return g;
}

/** The well-known way, for comparing: views from the whole upper half of a sphere, G by G of them, the nearest three blended with their depth. items: [{at, ball}] */
export function octaMaterial(C, set, G, { painted = null, flat = false } = {}) {
  const { U, shade } = C, mat = new THREE.MeshStandardNodeMaterial({ roughness: 0.8, alphaTest: 0.40, shadowSide: THREE.DoubleSide }), put = attribute('iAt', 'vec4'), how = attribute('iHow', 'vec4'), tab = attribute('iTab', 'vec4'), sheds = attribute('iMore', 'vec2').x, q = attribute('position', 'vec3'), cs = cos(put.w), sn = sin(put.w), size = vec3(how.x, how.y, how.x), ball = tab.w;
  const turn = (v) => vec3(v.x.mul(cs).add(v.z.mul(sn)), v.y, v.z.mul(cs).sub(v.x.mul(sn))), back = (v) => vec3(v.x.mul(cs).sub(v.z.mul(sn)), v.y, v.x.mul(sn).add(v.z.mul(cs))), mid = put.xyz.add(turn(tab.xyz.mul(size)));
  const frame = (d) => { const r = normalize(vec3(d.z, 0, d.x.negate())); return [r, d.cross(r)]; }, stand = (d) => { const [r, u] = frame(d); return r.mul(q.x).add(u.mul(q.y)).mul(ball); };
  const lift = (d) => normalize(vec3(d.x, max(d.y, 0.03), d.z)), fold = (d) => { const p = d.xz.div(abs(d.x).add(abs(d.y)).add(abs(d.z))); return clamp(vec2(p.x.add(p.y), p.x.sub(p.y)).mul(0.5).add(0.5), 0, 1).mul(G - 1); }, open = (e) => { const g = e.div(G - 1).mul(2).sub(1), a = g.x.add(g.y).mul(0.5), b = g.x.sub(g.y).mul(0.5); return normalize(vec3(a, float(1).sub(abs(a)).sub(abs(b)), b)); };
  const cellAt = (e) => { const i = how.z.mul(G * G).add(e.y.mul(G)).add(e.x).add(0.01), row = floor(i.div(set.cols)); return vec2(i.sub(row.mul(set.cols)).floor(), row); };
  const eye = back(cameraPosition.sub(mid)).div(size), d = lift(normalize(eye)), local = stand(d); mat.positionNode = mid.add(turn(local.mul(size)));
  const e = fold(d), cell0 = min(floor(e), G - 2), f = e.sub(cell0), low = step(f.x, f.y), corners = [cell0, cell0.add(vec2(low.oneMinus(), low)), cell0.add(1)], weights = varying(vec3(float(1).sub(max(f.x, f.y)), abs(f.x.sub(f.y)), min(f.x, f.y)));
  const views = corners.map((c) => { const df = open(c), [r, u] = frame(df), ray = local.sub(eye), k = dot(eye.negate(), df).div(dot(ray, df)), hit = eye.add(ray.mul(k)), dir = normalize(ray), slope = vec2(dot(dir, r), dot(dir, u)).div(dot(dir, df)); return { at: varying(vec4(dot(hit, r), dot(hit, u), slope.x.mul(ball), slope.y.mul(ball)).div(ball)), cell: varying(cellAt(c)) }; });
  const look = (cell, p) => cell.add(clamp(vec2(p.x.mul(0.5).add(0.5), float(0.5).sub(p.y.mul(0.5))), 0.004, 0.996)).div(vec2(set.cols, set.rows)), w = [weights.x, weights.y, weights.z]; let A = null, B = null;
  views.forEach((v, i) => { const z = flat ? float(0) : texture(set.B, look(v.cell, v.at.xy)).z.mul(2).sub(1), p = v.at.xy.add(v.at.zw.mul(z)), a = texture(set.A, look(v.cell, p)), b = texture(set.B, look(v.cell, p)), k = w[i].mul(a.a); A = A ? A.add(vec4(a.rgb.mul(k), k)) : vec4(a.rgb.mul(k), k); B = B ? B.add(b.mul(k)) : b.mul(k); });
  const sum = max(A.a, 0.01), rgb0 = A.rgb.div(sum), b = B.div(sum), vc = varying(cs), vs = varying(sn), no = openNormal(b.xy), normal = vec3(no.x.mul(vc).add(no.z.mul(vs)), no.y, no.z.mul(vc).sub(no.x.mul(vs))), rgb = rgb0.mul(rgb0), s = seasonal(C, rgb, b.w, normal, varying(how.w), varying(sheds), positionWorld);
  mat.colorNode = vec4(painted ? shade(rgb) : shade(s.lit), 1); mat.opacityNode = A.a; mat.normalNode = transformNormalToView(normal);
  { const ds = lift(normalize(back(vec3(SUNWARD.x, SUNWARD.y, SUNWARD.z)).div(size))), es = floor(fold(ds).add(0.5)), c = varying(cellAt(es)), [r, u] = frame(open(es)), l = stand(ds); mat.castShadowPositionNode = mid.add(turn(l.mul(size))); mat.maskShadowNode = texture(set.A, look(c, varying(vec2(dot(l, r), dot(l, u)).div(ball)))).a.greaterThan(0.4); }
  void U; void fract; void mix; void sqrt; void sign; return mat;
}
export const octaShots = (geometry, at, ball, G) => { const out = []; for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) out.push({ geometry, at, d: hemiDir(x / (G - 1) * 2 - 1, y / (G - 1) * 2 - 1), w: ball, h: ball, deep: ball }); return out; };

// ── the woods of a match ────────────────────────────────────────────────────────────────────────
export const TURNS = 6; const bounds = (g, turn, d) => { const p = g.attributes.position, c = Math.cos(turn), s = Math.sin(turn), { right, up } = basis(d), v = V(), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < p.count; i++) { v.set(p.getX(i) * c + p.getZ(i) * s, p.getY(i), p.getZ(i) * c - p.getX(i) * s); [v.dot(right), v.dot(up), v.dot(d)].forEach((x, a) => { lo[a] = Math.min(lo[a], x); hi[a] = Math.max(hi[a], x); }); } const m = lo.map((x, a) => (x + hi[a]) / 2); return { at: right.clone().multiplyScalar(m[0]).addScaledVector(up, m[1]).addScaledVector(d, m[2]), w: (hi[0] - lo[0]) / 2 * 1.03, h: (hi[1] - lo[1]) / 2 * 1.03, deep: (hi[2] - lo[2]) / 2 + 0.01 }; };
let album = null;
/** Only trunk and branches: they stand behind the leaves and show when those have fallen. */
const wood = (g) => { const l = g.attributes.aLeaf, keep = []; for (let i = 0; i < l.count; i += 3) if (l.getW(i) < 0.5 && l.getY(i) < 0.5) keep.push(i, i + 1, i + 2); const o = new THREE.BufferGeometry(); for (const [name, a] of Object.entries(g.attributes)) { const d = new Float32Array(keep.length * a.itemSize); keep.forEach((v, i) => { for (let c = 0; c < a.itemSize; c++) d[i * a.itemSize + c] = a.array[v * a.itemSize + c]; }); o.setAttribute(name, new THREE.BufferAttribute(d, a.itemSize)); } return o; };
/** Photographs every kind of tree at six turns, once for each visit. models: { kind: body } */
function treePictures(renderer, models, evergreen, cell) { if (album?.cell === cell) return album; album?.set.dispose(); const shots = [], cells = {}, all = Object.entries(models); for (const [kind, g] of [...all, ...all.filter(([k]) => +k !== evergreen).map(([k, g]) => ['wood' + k, wood(g)])]) for (let t = 0; t < TURNS; t++) { const turn = t / TURNS * Math.PI * 2, look = bounds(g, turn, LOOK), sun = bounds(g, turn, SUNWARD); shots.push({ geometry: g, turn, d: LOOK, ...look }, { geometry: g, turn, d: SUNWARD, ...sun }); (cells[kind] ||= []).push({ look, sun, cell: shots.length - 2, sunCell: shots.length - 1 }); } return (album = { cell, cells, set: photograph(renderer, shots, cell) }); }
/** trees: [{ key, x, y, z, w, h, kind, turn, id }]. One draw for each big square of land. */
export function createStand(renderer, group, C, Q, models, trees, evergreen) {
  const { set, cells } = treePictures(renderer, models, evergreen, { low: 128, mid: 192, high: 256 }[Q.level] || 192), mat = standingMaterial(C, set), squares = new Map(), where = new Map(), all = [], branches = [], SIDE = 40; for (const t of trees) { const k = Math.floor(t.x / SIDE) + ',' + Math.floor(t.z / SIDE); (squares.get(k) || squares.set(k, []).get(k)).push({ ...t, sheds: t.kind === evergreen ? 0 : 1, ...cells[t.kind][t.turn] }); }
  const lay = (list, to) => { const mesh = new THREE.Mesh(standing(set, list), mat); mesh.name = 'tree'; mesh.castShadow = mesh.receiveShadow = true; group.add(mesh); to.push(mesh); list.forEach((t, i) => { if (t.key != null) (where.get(t.key) || where.set(t.key, []).get(t.key)).push([mesh, i]); }); };
  for (const list of squares.values()) { lay(list, all); const bare = list.filter((t) => t.sheds).map((t) => ({ ...t, sheds: 0, ...cells['wood' + t.kind][t.turn], x: t.x - LOOK.x * 0.012, y: t.y - LOOK.y * 0.012, z: t.z - LOOK.z * 0.012 })); if (bare.length) lay(bare, branches); }
  return { show(on) { for (const m of all) m.visible = on; const bare = on && C.U.bare.value > 0.005; for (const m of branches) m.visible = bare; }, gone(key) { for (const [mesh, i] of where.get(key) || []) for (const [name, n] of [['position', 12], ['aTo', 16]]) { const a = mesh.geometry.attributes[name]; a.array.fill(-99, i * n, i * n + n); a.addUpdateRange(i * n, n); a.needsUpdate = true; } where.delete(key); } };
}
