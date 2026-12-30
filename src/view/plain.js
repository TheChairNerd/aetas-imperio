// The plain picture: one flat colour for every kind of thing, no pictures laid over them, no light and no shadows. All its colours stand in this one table.
import * as THREE from 'three/webgpu';
import { uniform, uniformArray, attribute, varying, vec3, float, int, mix, step, abs, max, cos, sin, sqrt, Fn, normalize, modelNormalMatrix, normalLocal } from 'three/tsl';

export const PLAIN = {
  grass: '#8fb862', meadow: '#a3c672', wood: '#7ba655', sand: '#e4d09a', marsh: '#7d8f58', path: '#c9ae80', street: '#a7a39b', rock: '#a59c8e', snow: '#e9eff3',
  shallow: '#86cbe4', water: '#4597cf', deep: '#2b66a6', reeds: '#6fae9a', ice: '#d3e6ef',
  leaf: '#3f7d3c', needle: '#2b6249', palm: '#5a9a3a', cactus: '#4b9468', bush: '#5c8f45', berry: '#c43a72',
  gold: '#f4c534', stone: '#d3d6da', cliff: '#8c8073', earth: '#6d5b48', crop: '#dcc05a', fish: '#f3f1e4', wild: '#b5834f',
};
/** relief: 0 = every face of a thing in the very same colour, 1 = its top, its left and its right side in three tones. variety: how much one tree differs from the next.
 *  house, wall and folk: how much white is mixed into the player's colour, for roofs, for walls and for units. yard: how much black, for the plot a building stands on. */
export const FEEL = { relief: 1, variety: 0.16, house: 0.05, wall: 0.62, folk: 0.22, yard: 0.35 };

const raw = (hex, v = new THREE.Vector3()) => { const c = parseInt(hex.slice(1), 16); return v.set((c >> 16) / 255, (c >> 8 & 255) / 255, (c & 255) / 255); }, live = {}, felt = {};
/** A colour of the table. It goes to the screen as it is written there. */
export const tone = (name) => live[name] ||= uniform(raw(PLAIN[name]));
export const feel = (name) => felt[name] ||= uniform(FEEL[name]);
/** Changes a colour or a measure while the match runs: for the panel in which they are tried out. */
export function retint(name, v) { if (name in FEEL) { FEEL[name] = +v; feel(name).value = +v; } else { PLAIN[name] = v; raw(v, tone(name).value); } }

/** Three tones and no more: what faces the sky, what faces one side, what faces the other. */
export const tones = (N) => { const v = vec3(N).toVar(), side = mix(float(0.86), float(0.70), step(abs(v.z), abs(v.x))); return mix(float(1), mix(side, float(1), step(0.62, v.y)), feel('relief')); };
/** The player's colour, as the screen shows it. */
const shown = (c) => sqrt(max(vec3(c), 0));
/** What belongs to nobody, written as the colour of a player that comes out right. */
export const wildly = (c) => { const v = tone('wild').value, f = FEEL.folk, own = (x) => Math.max(0, (x - f) / (1 - f)) ** 2; return c.setRGB(own(v.x), own(v.y), own(v.z), THREE.LinearSRGBColorSpace); };
/** up: how much a face looks at the sky. */
export const housed = (c, up) => mix(shown(c), vec3(1), varying(mix(feel('wall'), feel('house'), step(0.25, up)))), clad = (c) => mix(shown(c), vec3(1), feel('folk')), yarded = (c) => mix(shown(c), vec3(0), feel('yard'));

/** Gives a material one colour (c, which may differ from thing to thing). N: where a face looks, in the world; null = it lies flat. */
export function plainly(C, m, c, N = normalize(modelNormalMatrix.mul(normalLocal)), lit = true) {
  m.colorNode = C.shade(N ? vec3(c).mul(varying(tones(N))) : vec3(c), lit); m.normalNode = m.emissiveNode = m.roughnessNode = m.metalnessNode = m.aoNode = m.receivedShadowPositionNode = null; m.daylight = float(1); m.raw = true; return m;
}

// ── trees: a trunk of four sides and a crown of seven, bent into every kind there is ──
/** kind: [colour, half as wide, where the crown begins, how pointed it is]. */
const LEAFY = ['leaf', 0.62, 0.24, 0], SHAPES = {
  spruce: ['needle', 0.50, 0.10, 1], fir: ['needle', 0.52, 0.10, 1], larch: ['needle', 0.46, 0.14, 1], scots: ['needle', 0.55, 0.45, 0.2], umbrella: ['needle', 0.80, 0.55, 0.1], poplar: ['leaf', 0.32, 0.10, 0.2], birch: ['leaf', 0.44, 0.22, 0.2], willow: ['leaf', 0.72, 0.16, 0], beech: ['leaf', 0.70, 0.22, 0],
  palm: ['palm', 0.72, 0.72, 0.35], coco: ['palm', 0.72, 0.76, 0.35], royal: ['palm', 0.66, 0.76, 0.35], date: ['palm', 0.74, 0.72, 0.35], fan: ['palm', 0.66, 0.66, 0.3], fish: ['palm', 0.62, 0.45, 0.2], ban: ['palm', 0.60, 0.30, 0.2], fern: ['palm', 0.72, 0.62, 0.3], bamb: ['palm', 0.40, 0.12, 0.1], kapok: ['leaf', 0.95, 0.55, 0], rain: ['leaf', 0.98, 0.45, 0], ficus: ['leaf', 0.78, 0.25, 0],
  acacia: ['leaf', 0.92, 0.62, 0.1], mesq: ['leaf', 0.72, 0.30, 0], palo: ['leaf', 0.66, 0.30, 0], josh: ['cactus', 0.50, 0.45, 0.1], quiv: ['cactus', 0.52, 0.55, 0.1], cand: ['cactus', 0.44, 0.30, 0], sag: ['cactus', 0.20, 0.02, 0], pipe: ['cactus', 0.32, 0.02, 0], ocot: ['cactus', 0.32, 0.10, 0], cent: ['cactus', 0.36, 0.02, 0.4],
  bush: ['bush', 0.42, 0.02, 0], berry: ['berry', 0.46, 0.02, 0], reed: ['reeds', 0.26, 0.02, 0.3],
}, HUES = ['leaf', 'needle', 'palm', 'cactus', 'bush', 'berry', 'reeds'];
/** One body for all of them: x = how far up its part, y and z = where round the stem, w = 1 for the crown; aSide: the middle of the face it belongs to. */
function body() {
  const at = [], mid = [], stem = (sides, ups, crown) => { for (let u = 0; u + 1 < ups.length; u++) for (let i = 0; i < sides; i++) { const a = i / sides * Math.PI * 2, b = (i + 1) / sides * Math.PI * 2, m = (a + b) / 2, lo = ups[u], hi = ups[u + 1], tip = crown && hi === 1; for (const [h, w] of [[lo, a], [hi, a], [tip ? lo : hi, b], ...(tip ? [] : [[lo, a], [hi, b], [lo, b]])]) { at.push(h, Math.cos(w), Math.sin(w), crown); mid.push((lo + hi) / 2, Math.cos(m), Math.sin(m)); } } };
  stem(4, [0, 1], 0); stem(7, [0, 0.16, 0.42, 0.72, 1], 1); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(at.length / 4 * 3), 3)); g.setAttribute('aPart', new THREE.BufferAttribute(new Float32Array(at), 4)); g.setAttribute('aSide', new THREE.BufferAttribute(new Float32Array(mid), 3)); return g;
}
/** The same doors as createWoods in woods.js. tall(name): how high a tree of that name is. */
export function createPlainWoods(group, C, tall) {
  const { U } = C, one = body(), mat = new THREE.MeshLambertNodeMaterial({ side: THREE.DoubleSide }), at = attribute('iAt', 'vec4'), who = attribute('iWho', 'vec4'), more = attribute('iMore', 'vec4'), part = attribute('aPart', 'vec4'), face = attribute('aSide', 'vec3'), crown = part.w, bulge = (t) => mix(sqrt(max(float(1).sub(t.mul(2).sub(1).mul(t.mul(2).sub(1))), 0)), float(1).sub(t), who.w), beds = new Set(); let tiny = false;
  mat.positionNode = Fn(() => { const t = part.x, foot = more.z, r = mix(float(0.055), bulge(t).mul(who.z), crown).mul(at.w), y = mix(t.mul(foot.add(0.1)), mix(foot, float(1), t), crown).mul(more.x), p = vec3(part.y.mul(r), y, part.z.mul(r)).toVar(), c = cos(more.y), s = sin(more.y); return at.xyz.add(vec3(p.x.mul(c).add(p.y.mul(s)), p.y.mul(c).sub(p.x.mul(s)), p.z)); })();
  const up = mix(float(0), face.x.sub(0.30).mul(1.9), crown), N = vec3(face.y, up, face.z), hue = uniformArray(HUES.map((k) => tone(k).value), 'vec3').element(int(who.x.add(0.5))), own = who.y.sub(0.5).mul(feel('variety')).add(1), c = mix(mix(tone('earth'), hue.mul(own), crown), tone('snow'), U.snow.mul(crown).mul(step(0.1, up)).mul(0.8));
  mat.colorNode = C.shade(varying(c.mul(tones(N)))); mat.daylight = float(1); mat.raw = true;
  return {
    bed(room, middle, radius) {
      const A = [0, 1, 2].map(() => { const a = new THREE.InstancedBufferAttribute(new Float32Array(room * 4), 4); a.setUsage(THREE.DynamicDrawUsage); return a; }), g = new THREE.InstancedBufferGeometry(); for (const k in one.attributes) g.setAttribute(k, one.attributes[k]); ['iAt', 'iWho', 'iMore'].forEach((k, i) => g.setAttribute(k, A[i])); g.instanceCount = 0; g.boundingSphere = new THREE.Sphere(middle.clone(), radius); const mesh = new THREE.Mesh(g, mat); mesh.name = 'tree'; mesh.visible = false; group.add(mesh);
      const place = new Int32Array(room).fill(-1), slot = new Int32Array(room); let many = 0; const show = () => { g.instanceCount = many; mesh.visible = many > 0 && !tiny; }, changed = () => { for (const a of A) a.needsUpdate = true; };
      const me = { set(i, t) { let p = place[i]; if (p < 0) { p = place[i] = many++; slot[p] = i; show(); } const [k, wide, foot, point] = SHAPES[t.name.replace(/\d+$/, '')] || LEAFY; A[0].setXYZW(p, t.x, t.y - (t.sink || 0), t.z, t.w); A[1].setXYZW(p, HUES.indexOf(k), t.id, wide, point); A[2].setXYZW(p, tall(t.name) * t.h, t.tilt || 0, foot, 0); changed(); },
        hide(i) { const p = place[i]; if (p < 0) return; const last = --many; place[i] = -1; if (p !== last) { const s = slot[p] = slot[last]; place[s] = p; for (const a of A) a.array.copyWithin(p * 4, last * 4, last * 4 + 4); changed(); } show(); }, count(n) { for (let i = n; i < room; i++) me.hide(i); }, fill(list) { list.forEach((t, i) => me.set(i, t)); me.count(list.length); }, mode: show }; beds.add(me); return me;
    },
    update(dist, yaw, span = 0) { const far = span > (tiny ? 250 : 260); if (far !== tiny) { tiny = far; for (const b of beds) b.mode(); } },
    drop() { for (const m of [...group.children]) if (m.material === mat) { group.remove(m); m.geometry.dispose(); } beds.clear(); mat.dispose(); },
  };
}
