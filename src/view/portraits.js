// Little pictures for the buttons, taken of the real models once, in the player's own colour.
import * as THREE from 'three/webgpu';
import { uv, transformNormalToView } from 'three/tsl';
import { createShared } from './shared.js';
import { createTroops, POSE } from './troops.js';
import { createBlocks } from './blocks.js';
import { plan } from './town.js';
import { order, whenReady } from './mason.js';
import { TURNED } from '../blocks/pieces.js';
import { UNITS, BUILDINGS } from '../sim/data.js';
import { TEX, loadNature, exactly } from './textures.js';
import { GREENS } from '../sim/nature.js';
import { at } from '../files.js';
/** Half the height of the picture and the height of its middle, for people and riders. Everything else is measured. */
const FRAME = { horse: [0.68, 0.66], camel: [0.80, 0.78], tusker: [1.0, 0.94], foot: [0.54, 0.58] }, WILD = new THREE.Color('#8b7355');

const SIZE = 128, IN = [0.59719, 0.35458, 0.04823, 0.076, 0.90834, 0.01566, 0.0284, 0.13383, 0.83777], OUT = [1.60475, -0.53108, -0.07367, -0.10208, 1.10813, -0.00605, -0.00327, -0.07276, 1.07602];
const mul = (m, a, b, c) => [m[0] * a + m[1] * b + m[2] * c, m[3] * a + m[4] * b + m[5] * c, m[6] * a + m[7] * b + m[8] * c], film = (v) => (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.432951) + 0.238081), gamma = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055) * 255;

/** An address for what is painted there. The browser packs it beside the game. */
const asPicture = async (c) => URL.createObjectURL(await new Promise((r) => c.toBlob(r, 'image/png')));
export function createPortraits(stage) {
  const { renderer, Q } = stage, scene = new THREE.Scene(), C = createShared(12), target = new THREE.RenderTarget(SIZE, SIZE, { type: THREE.HalfFloatType, samples: 4 }), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 40), done = new Map(), look = new THREE.Vector3(), clear = new THREE.Color(); let line = Promise.resolve();
  C.seen.fill(255); C.veilTex.needsUpdate = true; C.U.sky.value.set('#cfe0f2').multiplyScalar(0.62); C.U.sun.value.set('#fff0d2').multiplyScalar(1.2);
  const hemi = new THREE.HemisphereLight('#d5e4f5', '#8a7350', 1.9), sun = new THREE.DirectionalLight('#ffedcc', 3.9); sun.position.set(-0.55 * 9 + 6, 0.78 * 9, 0.36 * 9 + 6); sun.target.position.set(6, 0, 6); scene.add(hemi, sun, sun.target);
  const troops = createTroops(scene, C, Object.fromEntries(Object.entries(UNITS).filter(([, u]) => u.base).map(([k, u]) => [k, u.base]))), blocks = createBlocks(C, { ...Q, level: 'mid' });
  function frame(half, y, yaw, pitch) { cam.left = cam.bottom = -half; cam.right = cam.top = half; look.set(6, y, 6); cam.position.set(6 + Math.sin(yaw) * Math.cos(pitch) * 14, y + Math.sin(pitch) * 14, 6 + Math.cos(yaw) * Math.cos(pitch) * 14); cam.lookAt(look); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
  /** Puts a figure of any size right into the picture. */
  function fit(type, turn, yaw, pitch) {
    const p = troops.figure(type).get().position, c = Math.cos(turn), s = Math.sin(turn), cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch); let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
    for (let i = 0; i < p.count; i++) { const a = p.getX(i) * 0.88, b = p.getY(i) * 0.88, d = p.getZ(i) * 0.88, x = a * c + d * s, z = d * c - a * s, u = x * cy - z * sy, v = b * cp - (x * sy + z * cy) * sp; if (u < x0) x0 = u; if (u > x1) x1 = u; if (v < y0) y0 = v; if (v > y1) y1 = v; }
    const half = Math.max(x1 - x0, y1 - y0) * 0.52, mx = (x0 + x1) / 2, my = (y0 + y1) / 2; frame(half, 0, yaw, pitch); cam.left = mx - half; cam.right = mx + half; cam.bottom = my - half; cam.top = my + half; cam.updateProjectionMatrix();
  }
  async function shoot() {
    const alpha = renderer.getClearAlpha(); renderer.getClearColor(clear); renderer.setClearColor(0x000000, 0); renderer.setRenderTarget(target); renderer.render(scene, cam); renderer.setRenderTarget(null); renderer.setClearColor(clear, alpha);
    const raw = await renderer.readRenderTargetPixelsAsync(target, 0, 0, SIZE, SIZE), c = Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE }), g = c.getContext('2d', { willReadFrequently: true }), im = g.createImageData(SIZE, SIZE), up = stage.kind !== 'WebGPU', f = raw instanceof Uint16Array ? THREE.DataUtils.fromHalfFloat : (v) => v;
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) { const i = ((up ? SIZE - 1 - y : y) * SIZE + x) * 4, o = (y * SIZE + x) * 4, a = Math.min(1, f(raw[i + 3])); if (a < 0.004) continue; const k = 1.12 / 0.6 / a, p = mul(IN, f(raw[i]) * k, f(raw[i + 1]) * k, f(raw[i + 2]) * k).map(film), q = mul(OUT, ...p); for (let j = 0; j < 3; j++) im.data[o + j] = gamma(Math.min(1, Math.max(0, q[j]))); im.data[o + 3] = a * 255; }
    g.putImageData(im, 0, 0); return asPicture(c);
  }
  const ask = (key, set) => { let p = done.get(key); if (!p) { p = line.then(async () => { const off = set(); try { return await shoot(); } finally { off?.(); } }).catch((e) => { console.warn('No portrait for ' + key, e); return ''; }); line = p; done.set(key, p); } return p; };
  return {
    /** type: a kind of unit; as: the name of its figure (lookOf), so that a champion is not shown as a militiaman. */
    async unit(type, color, as = type) {
      color ||= WILD; await troops.ready(as); return ask(`${as}|${color.getHexString()}`, () => { const b = UNITS[type].base || type, { kind } = troops.figure(as), ride = kind === 'horse', big = !ride && kind !== 'foot', k = FRAME[b] ? b : ride ? 'horse' : 'foot', turn = kind === 'boat' ? 1.35 : big ? 1.05 : k === 'foot' ? 0.62 : k === 'tusker' ? 0.75 : 1.0; if (big) fit(as, turn, 0.35, 0.34); else frame(...FRAME[k], 0.35, 0.30); troops.begin(); troops.add(as, 6, 0, 6, turn, ['fowler', 'horsebow', 'stonecaster', 'mangonel', 'boltcart', 'gunner', 'trooper', 'marksman', 'grenadier'].includes(b) ? POSE.shoot : POSE.idle, -99, 0.2, 1, color); troops.end(); return () => { troops.begin(); troops.end(); }; });
    },
    /** A piece of scenery, 'x.log' and the like. */
    async thing(key, a = 3, l = 'ws', team = undefined) { const q = { key, a, r: 'eu', p: 0, l, v: 0, team }, e = await whenReady(order(q, true)); if (e.wrong) return ''; return ask(e.name, () => { const o = blocks.stand(e, q), b = e.solid.boundingBox, wide = Math.max(b.max.x - b.min.x, b.max.z - b.min.z), tall = Math.max(e.tall, 0.25); frame(Math.max(wide * 0.62, (tall * 0.84 + wide * 0.6) * 0.52, 0.2), tall * 0.42, Math.PI / 4, 0.55); o.position.set(6 - (b.max.x + b.min.x) / 2, 0, 6 - (b.max.z + b.min.z) / 2); scene.add(o); return () => blocks.drop(o); }); },
    /** A rock (sim/nature.js) as it lies in the land, or a plant out of its album. */
    async nature(name) {
      const g = GREENS[name]; if (g) { const key = 'n.' + name; if (!done.has(key)) done.set(key, (async () => { const dir = 'tex/round' + (g.of[0] === 'woods' ? '' : '-' + g.of[0]) + '/s/' + g.of[1], [a, b] = await Promise.all(['', '-g'].map(async (e) => createImageBitmap(await (await fetch(at(dir + e + '.webp'))).blob()))), w = a.width / 6, h = a.height / 4, G = b.width / 6, c = Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE }), x = c.getContext('2d', { willReadFrequently: true }), put = (im, w, y) => { x.clearRect(0, 0, SIZE, SIZE); x.drawImage(im, 0, y, w, w, 4, 4, SIZE - 8, SIZE - 8); return x.getImageData(0, 0, SIZE, SIZE).data; }, m = put(b, G, G), sky = put(b, G, G * 5), p = x.createImageData(SIZE, SIZE), q = put(a, w, h); void h; /* blue says what is leaf (round.js) */ for (let i = 0; i < q.length; i += 4) { const leaf = Math.min(1, q[i + 2] / 160), lit = 0.25 + (sky[i] / 128) ** 2 * 1.25; p.data[i] = q[i] * lit * (1 + leaf * 0.10); p.data[i + 1] = q[i + 1] * lit * (1 - leaf * 0.06); p.data[i + 2] = (q[i] * 0.72 * (1 - leaf) + q[i + 1] * 0.48 * leaf) * lit; p.data[i + 3] = m[i]; } x.putImageData(p, 0, 0); return asPicture(c); })().catch((e) => { console.warn('No portrait for ' + name, e.message); return ''; })); return done.get(key); }
      const T = await loadNature(); return ask('n.' + name, () => { const b = T.geo[name], m = Object.assign(new THREE.MeshStandardNodeMaterial({ map: T.colour, aoMap: T.sky, roughness: 0.93, color: new THREE.Color(1.9, 1.8, 1.65) }), { normalNode: transformNormalToView(exactly(T.normal, uv()).rgb.mul(2).sub(1)) }), o = new THREE.Mesh(b, m), q = b.boundingBox || (b.computeBoundingBox(), b.boundingBox), wide = Math.hypot(q.max.x - q.min.x, q.max.z - q.min.z) * 0.86, tall = q.max.y, water = name === 'falls' ? new THREE.Mesh(new THREE.PlaneGeometry(0.62, 2.0), new THREE.MeshStandardMaterial({ color: '#cfe4ea', roughness: 0.5, transparent: true, opacity: 0.86 })) : null; o.position.set(6, 0, 6); o.rotation.y = Math.PI / 4; if (water) { water.position.set(0, 1.02, 0.62); o.add(water); } frame(Math.max(wide * 0.54, (tall * 0.84 + wide * 0.5) * 0.5), tall * 0.44, Math.PI / 4, 0.55); scene.add(o); return () => { scene.remove(o); m.dispose(); water?.geometry.dispose(); water?.material.dispose(); }; });
    },
    /** hue: 0–7, whose colour it wears; age: how it is built then. */
    async house(type, realm, hue = 0, age = 1, line = undefined) {
      const wall = BUILDINGS[type].wall, q = plan(type, realm, age, hue, 0, wall ? (BUILDINGS[type].gate ? TURNED : 3) : undefined, line), e = await whenReady(order(q, true)); if (e.wrong) return ''; return ask(e.name, () => { const o = blocks.stand(e, q), s = BUILDINGS[type].size, tall = Math.min(e.tall, s * 1.9); frame(Math.max(s * 0.64, (tall * 0.84 + s * 0.70) * 0.5), tall * 0.42, Math.PI / 4, 0.60); o.position.set(6, 0, 6); scene.add(o); return () => blocks.drop(o); });
    },
  };
}
