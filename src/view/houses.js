// Every building: a plain shell with the paint and the light of a richly detailed model baked onto it (tools/art/designs.py, bake.py, finish.py).
import { at } from '../files.js';
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Fn, attribute, uniform, texture, uv, positionLocal, positionGeometry, positionWorld, normalWorldGeometry, cameraViewMatrix, vec2, vec3, vec4, float, mix, smoothstep, step, sin, Discard } from 'three/tsl';
import { BUILDINGS } from '../sim/data.js';
import { PLANT } from './textures.js';
import { sheaf, leafMaterial } from './green.js';

export const LOOKS = ['timber', 'river', 'coast', 'felt'];
/** Before and after the Middle Ages everybody builds alike: one set for each age (tools/art/town.py). In between, every family has its own, and its great houses
 *  grow richer with the ages: timber2-hall, timber3-hall, timber4-hall. */
export const AGE_LOOK = { 1: 'dark', 5: 'steam', 6: 'iron', 7: 'glass', 8: 'space' }, SETS = {};
/** The sets a realm builds with in an age, the best first: its own age's, then those of the ages before it, back to the steam age; then the great houses of its family. */
export const setsOf = (look, charter) => { const a = [], c = Math.min(4, charter); if (charter === 1) a.push('dark'); for (let k = charter; k > 4; k--) a.push(AGE_LOOK[k]); for (let i = c; i > 1; i--) a.push(look + i); return a; };
/** How wide the plot was when a design was drawn; where the game gives it a wider one, the building grows. */
const DRAWN = { market: 3, workyard: 3, college: 3, beacon: 4 }, STANDS = { plant: 'forge', airfield: 'market', lab: 'college' };
/** Where the sun stands. It never moves, so its light on the buildings is baked: bake.py knows the same direction. */
export const SUN = new THREE.Vector3(-0.55, 0.78, 0.36).normalize();
const KINDS = [...Object.keys(BUILDINGS), 'gateturn', 'wallx', 'wallz', 'picketturn', 'palisadex', 'palisadez', 'cottage2', 'cottage3', 'ruin'], shelf = new Map();
const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)), get = async (f) => { const r = await fetch(at('models/' + f)); if (!r.ok) throw new Error('Missing building ' + f); return r; };
const smooth = (t) => { t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; };

async function load(name, half, small) {
  const dir = half ? 'half/' : '', [info, paint, lit] = await Promise.all([get(name + '.json').then((r) => r.json()), get(dir + name + '.webp').then((r) => r.blob()).then((b) => createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })), get(dir + name + '-l.webp').then((r) => r.blob()).then((b) => createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }))]);
  const pixels = (im) => { const w = small ? im.width >> 1 : im.width, h = small ? im.height >> 1 : im.height, c = typeof OffscreenCanvas === 'undefined' ? Object.assign(document.createElement('canvas'), { width: w, height: h }) : new OffscreenCanvas(w, h), g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, w, h); im.close(); return g.getImageData(0, 0, c.width, c.height).data; };
  const S = small ? lit.width >> 1 : lit.width, H = S >> 1, px = pixels(lit), light = new Uint8Array(S * S * 2), mask = new Uint8Array(H * H * 2); for (let i = 0, n = S * S; i < n; i++) { light[i * 2] = px[i * 4]; light[i * 2 + 1] = px[(n + i) * 4]; } for (let y = 0, o = S * S * 2; y < H; y++) for (let x = 0; x < H; x++) { const i = (y * H + x) * 2, q = (o + y * S + x) * 4; mask[i] = px[q]; mask[i + 1] = px[q + H * 4]; }
  const P = small ? paint.width >> 1 : paint.width, colour = smooth(new THREE.DataTexture(new Uint8Array(pixels(paint).buffer), P, P)); colour.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.BufferGeometry(), pos = new Int16Array(bytes(info.pos).buffer), nor = new Int8Array(bytes(info.nor).buffer), at = new Uint16Array(bytes(info.uv).buffer), way = bytes(info.way);
  geo.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(pos, (v) => v / 4096), 3)); geo.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(nor, (v) => v / 127), 3)); geo.setAttribute('uv', new THREE.BufferAttribute(Float32Array.from(at, (v, i) => (i & 1 ? 1 - v / 65535 : v / 65535)), 2)); geo.setAttribute('aSway', new THREE.BufferAttribute(Float32Array.from(way, (v) => v / 255), 2)); geo.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(info.tri).buffer), 1)); geo.computeBoundingBox(); geo.computeBoundingSphere();
  return { geo, colour, light: smooth(new THREE.DataTexture(light, S, S, THREE.RGFormat)), mask: smooth(new THREE.DataTexture(mask, H, H, THREE.RGFormat)), green: info.green, smoke: info.smoke, fire: info.fire, tall: info.tall };
}
// ── the line: buildings are fetched one after the other, the urgent ones first ──
const asking = new Map(), line = [], calm = { on: false, level: 'high' }; let hands = 0, listed = null;
/** How fine the models of this device are: high, mid or low. */
export const fineness = (level) => { calm.level = level; };
/** Which sets there are (public/models/ages.json). */
export const sets = () => (listed ||= get('ages.json').then((r) => r.json()).catch(() => ({ dark: [] })).then((l) => Object.assign(SETS, l)));
export const exists = (l, t) => (LOOKS.includes(l) ? KINDS.includes(t) && !(t in STANDS) : !!SETS[l]?.includes(t)), plainly = (t) => t.replace(/turn$|[23xz]$/, '');
/** The model a realm ought to show for a building in an age, whether it is here yet or not. */
export function best(type, look, charter = 0) { for (const l of setsOf(look, charter)) if (exists(l, type)) return `${l}-${type}`; if (exists(look, type)) return `${look}-${type}`; const p = STANDS[plainly(type)] || plainly(type); return p === type ? `${look}-cottage` : best(p, look, charter); }
function pump() { while (hands < (calm.on ? 2 : 6) && line.length) { const a = line.shift(); hands++; load(a.name, calm.level !== 'high', calm.level === 'low').catch((e) => { console.warn('No model for ' + a.name, e.message); return null; }).then((m) => { shelf.set(a.name, m); asking.delete(a.name); a.done(); setTimeout(() => { hands--; pump(); }, calm.on ? 90 : 0); }); } }
/** Asks for one model; now: before all that merely come along. */
export function ask(name, now = false) {
  if (shelf.has(name)) return Promise.resolve(); let a = asking.get(name); if (a && (!now || a.now)) return a.here; if (!a) { a = { name, now }; a.here = new Promise((r) => { a.done = r; }); asking.set(name, a); } else { const i = line.indexOf(a); if (i < 0) return a.here; line.splice(i, 1); a.now = true; }
  if (now) { const i = line.findIndex((q) => !q.now); line.splice(i < 0 ? line.length : i, 0, a); } else line.push(a); pump(); return a.here;
}
/** Everything a match shows in its first minutes; the rest comes in while people play, and whatever somebody builds comes at once.
 *  families: [{ look, charter }], the player's own first. told(done, all) reports how far it is. */
export async function loadFirst(families, level = 'high', told = null) {
  await sets(); calm.on = false; calm.level = level; const first = [...new Set(families.flatMap(({ look, charter }) => ['hall', 'cottage', 'granary', 'sawpit', 'delving', 'field'].map((t) => best(t, look, charter))))]; let done = 0;
  await Promise.all(first.map((n) => ask(n, true).then(() => told?.(++done, first.length)))); calm.on = true;
  const age = (k) => BUILDINGS[plainly(k)]?.charter || 1; for (const { look, charter } of families) for (const k of [...KINDS].sort((a, b) => Math.max(0, age(a) - charter) - Math.max(0, age(b) - charter))) if (!(k in STANDS)) { ask(best(k, look, charter)); ask(`${look}-${k}`); }
}

/** Brings the set of an age while the match goes on; the houses change their look as soon as it is there. */
const asked = new Set(); /** Counts the sets that arrived on the way, so that pictures of houses can be taken anew. */ export const came = { n: 0 }; export function bringAge(charter, look) { for (const l of [AGE_LOOK[charter], charter < 5 && charter > 1 && look + charter]) if (l && !asked.has(l)) { asked.add(l); sets().then(() => Promise.all((SETS[l] || []).map((k) => ask(`${l}-${k}`)))).then(() => came.n++); } }

/** Leaf cards of a building, from the list the workshop wrote down. */
function grow(list) {
  const g = sheaf(), UP = new THREE.Vector3(0, 1, 0); let h = 7; const rnd = () => { h = Math.imul(h ^ (h >>> 15), 2246822519) + 0x9e3779b9 | 0; h ^= h >>> 13; return (h >>> 0) / 4294967296; };
  for (const [k, ...a] of list) if (k !== 'wheat') g[k](...a); else for (let r = 0; r < 10; r++) for (let i = 0; i < 15; i++) { const x = -1.33 + i * 0.19 + (rnd() - 0.5) * 0.05, z = -1.32 + r * 0.293, t = rnd() * 3, s = 0.9 + rnd() * 0.25; for (let j = 0; j < 2; j++) { const q = t + j * Math.PI / 2; g.card(PLANT.wheat, new THREE.Vector3(x, 0.05, z), UP, new THREE.Vector3(Math.cos(q), 0, Math.sin(q)), 0.34 * s, 0.38 * s, UP, '#f2ddae', { sway: 0.8, shed: 2, dark: 0.55 }); } }
  return g.size ? g.done() : null;
}

export function createHouses(scene, C, Q) {
  const { U, n, shade } = C, cache = new Map(), own = (name, d) => uniform(d).onObjectUpdate(({ object }) => object.userData[name] ?? d), team = uniform(new THREE.Color()).onObjectUpdate(({ object }) => object.userData.team), raised = own('raised', 1), tall = own('tall', 1), burnt = own('burnt', 0), ghost = own('ghost', 0), sunView = cameraViewMatrix.mul(vec4(SUN.x, SUN.y, SUN.z, 0)).xyz.normalize();
  function surface(m) {
    const mat = new THREE.MeshLambertNodeMaterial(), q = uv(), lit = texture(m.light, q), mask = texture(m.mask, q), cloth = smoothstep(0.25, 0.75, mask.r), glow = mask.g, way = attribute('aSway', 'vec2'), sway = way.x, grain = n(positionWorld.xz.mul(0.31).add(positionWorld.y.mul(0.27))), sky = lit.r.mul(lit.r).mul(1.5), sun = lit.g.mul(lit.g);
    mat.positionNode = Fn(() => { const p = positionLocal.toVar(); p.z.addAssign(sin(positionLocal.x.mul(9).sub(U.time.mul(5.2)).add(positionLocal.y.mul(3))).mul(sway).mul(0.055)); p.y.addAssign(sin(positionLocal.x.mul(6).sub(U.time.mul(4.1))).mul(sway).mul(0.02)); return p; })();
    let c = texture(m.colour, q).rgb; c = mix(c, vec3(team).mul(c.g.mul(1.5)), cloth);
    // Snow settles where the sky can see: on ledges and tiles first, into the joints last.
    const up = normalWorldGeometry.y, lie = smoothstep(float(1.02).sub(U.snow.mul(0.80)), float(1.18).sub(U.snow.mul(0.80)), up.mul(0.62).add(n(positionWorld.xz.mul(0.23)).a.mul(0.34)).add(sky.mul(0.22))).mul(smoothstep(0.10, 0.45, up)).mul(smoothstep(0.02, 0.2, U.snow)).mul(cloth.add(glow).oneMinus().max(0)); const low = smoothstep(0.09, 0.03, positionGeometry.y), field = mix(vec3(0.34, 0.41, 0.54), vec3(0.58, 0.63, 0.71), smoothstep(0.25, 0.7, n(positionWorld.xz.mul(0.23)).a)); c = mix(c, mix(mix(vec3(0.50, 0.57, 0.68), vec3(0.78, 0.82, 0.88), grain.a), field, low), mix(lie.mul(0.93), smoothstep(0.1, 0.8, U.snow).mul(0.96), low.mul(step(0.5, up))));
    // Damage: soot first, then holes knocked into walls and roofs, with a charred edge.
    const harm = burnt.max(0.0001).pow(0.6), soot = smoothstep(float(1.34).sub(harm.mul(0.85)), float(1.60).sub(harm.mul(0.85)), n(positionWorld.xz.mul(0.19).add(positionWorld.y.mul(0.23))).r.mul(1.25).add(grain.a.mul(0.3)).add(positionGeometry.y.div(tall).mul(0.25))).mul(step(0.02, burnt)); c = mix(c, vec3(0.03, 0.026, 0.024), soot.mul(0.78)); const torn = n(positionWorld.xz.mul(0.62)).r.add(n(vec2(positionWorld.x.add(positionWorld.z.mul(0.6)), positionWorld.y.mul(1.25)).mul(0.66)).r).mul(0.5).add(n(positionWorld.xz.mul(1.9).add(positionWorld.y.mul(1.3))).g.sub(0.5).mul(0.22)).sub(float(0.94).sub(harm.mul(0.60).min(0.43))), solid = smoothstep(0.22, 0.42, positionGeometry.y).mul(step(0.02, burnt)); c = mix(c, vec3(0.055, 0.04, 0.03), smoothstep(-0.09, 0.0, torn).mul(solid).mul(0.8)); c = mix(c, vec3(0.006, 0.005, 0.005), smoothstep(0.0, 0.03, torn).mul(solid));
    const tinge = (v) => mix(v, mix(vec3(0.25, 0.75, 0.35), vec3(0.85, 0.18, 0.12), step(1.5, ghost)), step(0.5, ghost).mul(0.6)), rise = Fn(([v]) => { const cut = positionGeometry.y.sub(tall.mul(raised)).add(n(positionWorld.xz.mul(0.9)).a.sub(0.5).mul(0.35)); const floor = step(positionGeometry.y, 0.07); Discard(cut.greaterThan(0.0).and(raised.lessThan(0.999)).and(floor.lessThan(0.5))); Discard(floor.greaterThan(0.5).and(raised.lessThan(0.999)).and(sky.lessThan(0.30))); /* the ground under a house that is not there yet is not dark */ Discard(way.y.add(n(positionWorld.xz.mul(0.35)).r.sub(0.5).mul(0.9)).add(n(positionWorld.xz.mul(2.3)).g.sub(0.5).mul(0.5)).lessThan(0.42).and(way.y.lessThan(0.99))); return v; });
    // The sun's light is in the picture already; the lamp of the scene only adds its colour and the shadows of whatever stands in front.
    const paint = tinge(shade(c)); mat.colorNode = rise(paint.mul(sun)); mat.normalNode = sunView; mat.receivedShadowPositionNode = positionWorld.add(vec3(SUN.x, SUN.y, SUN.z).mul(0.85)); mat.aoNode = float(0);
    const flick = sin(U.time.mul(7).add(positionWorld.x.mul(3))).mul(0.12).add(sin(U.time.mul(12.7)).mul(0.06)).add(0.95), tint = mix(vec3(1.16, 0.98, 0.78), vec3(1), smoothstep(0.05, 0.75, sky)); mat.emissiveNode = paint.mul(sky.mul(U.sky).mul(tint).mul(vec3(1.46, 1.36, 1.24)).add(glow.mul(flick).mul(mix(float(0.65), float(1.7), U.snow)))); mat.shadowSide = THREE.DoubleSide; return mat;
  }
  const leaf = leafMaterial(C, { many: false, fill: 0.30 }), lc = leaf.colorNode; leaf.colorNode = Fn(() => { Discard(positionGeometry.y.sub(tall.mul(raised)).greaterThan(0.0).and(raised.lessThan(0.999))); return lc; })();
  const scaffoldMat = new THREE.MeshStandardNodeMaterial({ roughness: 0.9 }); scaffoldMat.colorNode = shade(vec3(0.36, 0.24, 0.13).mul(n(positionWorld.xy.mul(0.9)).a.mul(0.8).add(0.6)));
  /** The model itself, or the nearest thing to it when it did not arrive: a match never stops for a missing house. */
  const stand = (type, look) => { const plain = type.replace(/turn$|[23xz]$/, ''); for (const t of [type, plain, STANDS[plain]]) for (const l of [look, ...LOOKS]) if (shelf.get(`${l}-${t}`)) return `${l}-${t}`; return null; };
  const model = (type, look) => { const key = stand(type, look); if (!key) return null; let g = cache.get(key); if (g) return g; const m = shelf.get(key), mat = surface(m), see = surface(m); see.transparent = true; see.opacity = 0.62; see.depthWrite = false; cache.set(key, g = { key, ...m, green: grow(m.green), mat, see }); return g; };
  const frames = new Map(), scaffold = (size, h) => { const key = size + '|' + Math.round(h); let g = frames.get(key); if (!g) { const p = [], s = size / 2 - 0.12, bar = (x, y, z, w, a, d) => p.push(new THREE.BoxGeometry(w, a, d).translate(x, y + a / 2, z)), H = Math.max(0.8, h * 0.8); for (const a of [-1, 1]) for (const b of [-1, 1]) bar(a * s, 0, b * s, 0.06, H, 0.06); for (let y = 0.5; y < H; y += 0.6) for (const a of [-1, 1]) { bar(0, y, a * s, s * 2, 0.045, 0.045); bar(a * s, y, 0, 0.045, 0.045, s * 2); } g = mergeGeometries(p); frames.set(key, g); } return g; };
  /** as: which model of that type, when there is more than one. */
  function make(type, look, color, as = type) { const g = model(as, look); if (!g) { const mesh = new THREE.Mesh(scaffold(BUILDINGS[type].size, 1.4), scaffoldMat); mesh.userData = { team: color, raised: 1, tall: 1.4, burnt: 0, ghost: 0 }; return { mesh, as, key: 'none', tall: 1.4, smoke: [], fire: [] }; } const mesh = new THREE.Mesh(g.geo, g.mat); mesh.layers.enable(1); /* seen in the water */ const kind = plainly(g.key.split('-')[1]), wide = LOOKS.includes(g.key.split('-')[0]) ? BUILDINGS[type].size / (DRAWN[kind] || (kind === plainly(type) || kind === 'ruin' ? 0 : BUILDINGS[kind]?.size) || BUILDINGS[type].size) : 1, high = 1 + (wide - 1) * 0.75, grown = (l) => (wide === 1 ? l : l.map(([x, y, z, ...r]) => [x * wide, y * high, z * wide, ...r])); if (wide !== 1) mesh.scale.set(wide, high, wide); mesh.castShadow = type !== 'field'; mesh.receiveShadow = true; mesh.userData = { team: color, raised: 1, tall: g.tall + 0.25, burnt: 0, ghost: 0 }; if (g.green) { const l = new THREE.Mesh(g.green, leaf); l.castShadow = Q.level === 'high' && type !== 'field'; l.receiveShadow = Q.fine; l.userData = mesh.userData; mesh.add(l); } return { mesh, as, key: g.key, tall: g.tall * high, smoke: grown(g.smoke), fire: grown(g.fire) }; }
  return { make, model, stand, known: (type, look) => !!shelf.get(`${look}-${type}`), /** How a realm builds in an age. */ family(type, look, charter) { const b = best(type, look, charter); if (!shelf.has(b)) ask(b, true); for (const l of setsOf(look, charter)) if (shelf.get(`${l}-${type}`)) return l; return look; }, scaffold: (type, h) => { const f = new THREE.Mesh(scaffold(BUILDINGS[type].size, h), scaffoldMat); f.castShadow = true; return f; }, ghost(type, look, color, as = type) { const o = make(type, look, color, as); if (o.key !== 'none') o.mesh.material = cache.get(o.key).see; o.mesh.castShadow = false; o.mesh.userData.ghost = 1; o.mesh.traverse((m) => { m.renderOrder = 2; }); /* after the water, or a dock would drown in it */ return o; } };
}
