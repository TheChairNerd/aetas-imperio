// The drawing machine, the sun and the eye. WebGPU where the browser gives it (https or localhost), WebGL 2 everywhere else.
import * as THREE from 'three/webgpu';
import { choosePacking } from './textures.js';
import { createFinish } from './finish.js';
import { me } from '../store.js';
import { unshaded } from './flat.js';

const ua = typeof navigator === 'undefined' ? '' : navigator.userAgent, query = new URLSearchParams(typeof location === 'undefined' ? '' : location.search);
export const DEVICE = { touch: typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches, phone: /iPhone|Android.*Mobile/.test(ua) || (typeof screen !== 'undefined' && Math.min(screen.width, screen.height) < 500), 
  /** Safari, and every browser on an iPhone or iPad: its WebGPU loses the device or stays black in scenes with many copies of a model (WebKit bugs 302711, 303203, 315186). */
  safari: /iPhone|iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) || (/Safari\//.test(ua) && !/Chrome|Chromium|Edg|Android/.test(ua)) };
/** What the player chose, or 'auto'. */
export const chosen = () => query.get('q') || localStorage.getItem('hm-look') || 'auto';
/** found: the level that fits this machine (src/device.js), for whoever leaves the choice to the game. */
export function quality(choice = chosen(), found = null) {
  const picked = choice === 'auto' ? found || (DEVICE.phone ? 'low' : DEVICE.touch ? 'mid' : 'high') : choice;
  // The lightest of all is the light one without everything that weak machines choke on: `least` says so.
  // Below it there is one without any shading, for phones (flat.js): `flat` says so, and all that `least` leaves out is left out there too.
  // And below that one the plain picture: a flat colour for every kind of thing (plain.js).
  if (picked === 'plain') return { name: 'plain', level: 'low', least: true, flat: true, plain: true, fine: false, ratio: 1.25, shadow: 0, msaa: false, glow: false };
  if (picked === 'flat') return { name: 'flat', level: 'low', least: true, flat: true, fine: false, ratio: 1.25, shadow: 0, msaa: false, glow: false };
  if (picked === 'min') return { name: 'min', level: 'low', least: true, fine: false, ratio: 1, shadow: 0, msaa: false, glow: false }; const level = ['low', 'mid', 'high'].includes(picked) ? picked : 'mid';
  return { name: level, level, least: false, fine: level !== 'low', ratio: { low: 1.25, mid: 1.6, high: 2 }[level] || 1.6, shadow: { low: 1024, mid: 2048, high: 3072 }[level] || 2048, msaa: level !== 'low', glow: level !== 'low' && !query.has('noglow') };
}
let shared = null, forced = null;
/** Can this visit draw the look of a macro photograph? Only from Fine on. */
export const lensed = () => !!shared?.Q.glow;
/** The picture in which the sun sees the land needs only its depths. three.js draws colours beside them that nobody reads: one channel of them is enough, a quarter of the room. */
{ const N = THREE.ShadowNode.prototype, own = N.setupRenderTarget; N.setupRenderTarget = function (...a) { const r = own.apply(this, a); r.shadowMap.texture.format = THREE.RedFormat; return r; }; }
/** One renderer for the whole visit: browsers allow only a few. */
export async function createStage(canvas, Q) {
  if (shared) return shared; const gl = DEVICE.safari || query.has('gl') || (Q.level === 'low' && !DEVICE.touch && !query.has('gpu')) || Q.least /* a third quicker on weak chips; ?gpu to compare */, renderer = new THREE.WebGPURenderer({ canvas, antialias: Q.msaa, forceWebGL: gl, powerPreference: 'high-performance' }); await renderer.init(); choosePacking(renderer);
  renderer.toneMappingExposure = 1.12; const finish = createFinish(renderer, Q); renderer.shadowMap.enabled = Q.shadow > 0; if (Q.least) THREE.MeshStandardNodeMaterial.prototype.setupLightingModel = THREE.MeshLambertNodeMaterial.prototype.setupLightingModel; /* plain light on everything: no gloss, a third of the work */ if (Q.flat) unshaded(); renderer.shadowMap.type = THREE.PCFShadowMap;
  let ratio = Math.min(devicePixelRatio || 1, Q.ratio), w = 1, h = 1, slow = 0, calm = 0, tried = [], floor = 25; const top = ratio, least = Q.least ? 0.5 : 0.75, stage = {
    renderer, Q, kind: renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL 2', get size() { return [w, h]; }, get ratio() { return ratio; }, onsize: null,
    fit() { const r = canvas.parentElement.getBoundingClientRect(); w = Math.max(1, r.width | 0); h = Math.max(1, r.height | 0); renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); finish.fit(); canvas.style.width = canvas.style.height = '100%'; stage.onsize?.(w, h); },
    /** Draws a picture on the screen, with its colours and its glow (finish.js). */ show: finish.show, ready: finish.ready, /** One picture that only collects what is still missing (shadows, the mirror, the glow): whatever is not ready is left out of it, and all of it is prepared at the same time. */ async gather(draw) { const list = renderer._compilationPromises = []; try { draw(); } finally { renderer._compilationPromises = null; } await Promise.all(list); }, /** The look of a macro photograph, 0 (none) to 1: what the player has chosen. Only where there is a glow too. */ get macro() { return forced ?? ({ off: 0, full: 1 }[me.macro] ?? 0.5); }, set macro(v) { forced = v; },
    /** Fewer pixels when the device cannot keep up, more again when it is calm. */
    pace(ms) { if (document.hidden || ms > 400) return; slow = slow * 0.95 + ms * 0.05; if (slow > floor && ratio > least && ++calm > 60) { calm = 0; tried.push(slow); if (tried.length > 2 && slow > tried[0] * 0.93) { floor = slow * 1.35; ratio = top; /* it is the screen that is slow, not the drawing: take the sharp picture back */ } else ratio = Math.max(least, ratio * 0.88); stage.fit(); } else if (slow < 17.5 && ratio < top && ++calm > 600) { ratio = Math.min(top, ratio * 1.08); calm = 0; stage.fit(); } }, get ms() { return slow; }, /** It has given up all the sharpness it may, and it is still slow. */ get panting() { return ratio <= least && slow > 34 && floor === 25; },
  };
  addEventListener('resize', () => stage.fit()); stage.fit(); return (shared = stage);
}

/** What the light is like while a story is told: colour and strength of the sun, and of the sky. */
const MOODS = { day: ['#ffffff', 1, '#ffffff', 1], dawn: ['#ffd2b2', 0.78, '#c3cce8', 0.86], dusk: ['#ffdcbc', 0.68, '#c3b9d2', 0.80], night: ['#d3daee', 0.27, '#bcc8e2', 0.46], storm: ['#a9b9ca', 0.3, '#93a4b8', 0.84], heat: ['#fff0cf', 1.08, '#fff3dc', 1.02] };

export function createScene(stage, N) {
  const now = { a: new THREE.Color('#fff'), i: 1, b: new THREE.Color('#fff'), j: 1 }, goal = { a: new THREE.Color('#fff'), i: 1, b: new THREE.Color('#fff'), j: 1 }, HEMI = new THREE.Color('#aac8f4'), SNOWY = new THREE.Color('#cddcf0'); let moved = 0;
  const scene = new THREE.Scene(), sky = new THREE.Color('#9fb4c4'); scene.userData.flat = !!stage.Q.flat; scene.background = new THREE.Color('#0b0d11'); const hemi = new THREE.HemisphereLight('#aac8f4', '#7a6a58', 1.15), sun = new THREE.DirectionalLight('#ffe2b8', 3.3); sun.shadow.camera.layers.enable(3); /* bodies that only throw a shadow: round.js */ scene.add(hemi, sun, sun.target); hemi.layers.enable(1); sun.layers.enable(1); /* they shine in the mirror of the water too */ sun.castShadow = stage.Q.shadow > 0; sun.shadow.mapSize.setScalar(stage.Q.shadow || 16); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
  const dir = new THREE.Vector3(-0.55, 0.78, 0.36).normalize(), q = new THREE.Vector3(), warm = new THREE.Color(), SUN = ['#ffe6bf', '#fff0d2', '#ffcf94', '#dfe8ff'], POW = [3.2, 3.6, 3.1, 2.5], HEM = [1.45, 1.4, 1.35, 1.6];
  return {
    scene, sun, hemi, sky,
    /** night, storm, dusk, dawn or day; it comes slowly, or at once. */
    mood(name, atOnce = false) { const [a, i, b, j] = MOODS[name] || MOODS.day; goal.a.set(a); goal.i = i; goal.b.set(b); goal.j = j; if (atOnce) { now.a.copy(goal.a); now.b.copy(goal.b); now.i = i; now.j = j; } },
    /** year = 0..4, spring to winter */
    update(at, dist, year, wide = false, balmy = false /* where there is no winter, its light is that of spring */) {
      const of = (i) => (balmy && i === 3 ? 0 : i), a = of(Math.floor(year) % 4), b = of((Math.floor(year) + 1) % 4), t = THREE.MathUtils.smoothstep(year % 1, 0.75, 1); sun.color.set(SUN[a]).lerp(warm.set(SUN[b]), t); sun.intensity = POW[a] + (POW[b] - POW[a]) * t; hemi.intensity = HEM[a] + (HEM[b] - HEM[a]) * t;
      const c = performance.now(), k = 1 - Math.exp(-Math.min(0.2, (c - moved) / 1000) * 1.1); moved = c; now.a.lerp(goal.a, k); now.b.lerp(goal.b, k); now.i += (goal.i - now.i) * k; now.j += (goal.j - now.j) * k; sun.color.multiply(now.a); sun.intensity *= now.i; hemi.color.copy(HEMI).lerp(SNOWY, a === 3 ? 1 - t : b === 3 ? t : 0).multiply(now.b); hemi.intensity *= now.j;
      const r = Math.min(Math.max(34, N * 0.74), dist * 0.78 + 3), high = 42 + Math.max(0, r - 34), cam = sun.shadow.camera; if (Math.abs(cam.right - r) > 0.5) { cam.left = cam.bottom = -r; cam.right = cam.top = r; cam.near = 1; cam.far = 48 + high + Math.max(0, r - 34) * 0.85; cam.updateProjectionMatrix(); }
      const texel = 2 * cam.right / sun.shadow.mapSize.x; q.copy(at); q.x = Math.round(q.x / texel) * texel; q.z = Math.round(q.z / texel) * texel; sun.target.position.copy(q); sun.position.copy(q).addScaledVector(dir, high);
    },
  };
}

export function createEye(N, heightAt) {
  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 220), at = new THREE.Vector3(N / 2, 0, N / 2), want = { x: N / 2, z: N / 2, dist: 24, yaw: Math.PI / 4 }, cur = { ...want }, ray = new THREE.Raycaster(), v2 = new THREE.Vector2(), hit = new THREE.Vector3(), clamp = THREE.MathUtils.clamp, NORTH = Math.PI / 4, on = (x, z) => heightAt(clamp(x, 0, N), clamp(z, 0, N)); let w = 1, h = 1, shake = 0, far = 64, whole = false, foot = null, shot = null /* the view of somebody else, which this eye takes on */;
  /** How high the eye takes the land to be: low hills count half, a tableland or a mountain fully, and all of it softly, so that no cliff makes it jump. */
  const stands = () => { let s = 0; for (const [i, j] of [[0, 0], [2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5], [4, 4], [-4, 4], [4, -4], [-4, -4]]) { const g = on(cur.x + i, cur.z + j); s += g < 1.7 ? g * 0.5 + 0.2 : g - 0.65; } return s / 9; };
  const pitch = (d) => THREE.MathUtils.lerp(0.56, 0.82, clamp((d - 8) / 20, 0, 1)) + 0.30 * clamp((d - 40) / 80, 0, 1), /* so far away that the whole land is in the picture, whatever shape the screen has */ all = () => { const t = 2 * Math.tan(camera.fov * Math.PI / 360), wide = N * 1.42; return Math.max(far, wide * 1.06 / (t * camera.aspect), wide * 0.98 / t); }, bound = () => { want.x = clamp(want.x, 2, N - 2); want.z = clamp(want.z, 2, N - 1); want.dist = clamp(want.dist, 8, whole ? all() : far); if (whole) { /* the higher, the nearer to the middle */ const a = all(), r = (N / 2 - 2) * clamp((a - want.dist) / (a * 0.6), 0, 1); want.x = clamp(want.x, N / 2 - r, N / 2 + r); want.z = clamp(want.z, N / 2 - r, N / 2 + r); } };
  const lens = () => (w < h ? 44 : 30), half = (deg) => Math.tan(deg * Math.PI / 360), fits = () => Math.atan(half(shot.fov) * Math.max(1, shot.aspect * h / w)) * 360 / Math.PI;
  /** Whoever moves the view while it is somebody else's has their own again, from the same place. */
  const free = () => { if (!shot) return; const k = half(camera.fov) / half(lens()); shot = null; camera.fov = lens(); camera.updateProjectionMatrix(); want.dist *= k; cur.dist *= k; bound(); eye.freed?.(); };
  const eye = {
    /** Shows exactly what somebody else saw on their screen: { x, z, dist, yaw, aspect, fov }, or null: no longer. Their whole picture fits into this one. */
    mimic(v) { if (!v) { free(); return; } shot = v; const f = fits(); if (Math.abs(f - camera.fov) > 0.01) { camera.fov = f; camera.updateProjectionMatrix(); } }, /** Called when the player takes the view back. */ freed: null, /** How large their picture lies on this screen: k = its height in heights of this one; or null. */ get shot() { return shot && { k: half(shot.fov) / half(camera.fov), aspect: shot.aspect }; },
    camera, at, want, cur, bound, get dist() { return cur.dist; }, /** Pixels that one tile takes on the screen. */ get tile() { return h / (2 * cur.dist * Math.tan(camera.fov * Math.PI / 360)); }, /** How many tiles there are from the top of the picture to the bottom, in the middle distance: what is too small to be seen goes by this, whatever screen it is. */ get span() { return 2 * cur.dist * Math.tan(camera.fov * Math.PI / 360); }, get yaw() { return cur.yaw; }, shake(v) { shake = Math.max(shake, v); }, set far(v) { far = v; }, /** For those who only look on: the eye may rise until it sees the whole land. */ get whole() { return whole; }, set whole(v) { whole = v; bound(); },
    resize(a, b) { w = a; h = b; camera.aspect = w / h; camera.fov = shot ? fits() : lens(); camera.updateProjectionMatrix(); if (whole) bound(); },
    /** The spot on the land under a pixel; lift = that many tiles above the land. */
    ground(x, y, lift = 0) { v2.set(x / w * 2 - 1, 1 - y / h * 2); ray.setFromCamera(v2, camera); const o = ray.ray.origin, d = ray.ray.direction; if (d.y > -0.02) return null; /* down along the ray until it is under the ground, then back and forth to the very spot */ const gap = (t) => { hit.copy(o).addScaledVector(d, t); return hit.y - lift - on(hit.x, hit.z); }; let t = Math.max(0, (8.5 + lift - o.y) / d.y), end = (lift - 1.5 - o.y) / d.y, a = t; while (t < end && gap(t) > 0) { a = t; t += 0.3; } for (let i = 0; i < 9; i++) { const m = (a + t) / 2; if (gap(m) > 0) a = m; else t = m; } gap(t); return { x: hit.x, y: hit.z }; },
    /** How high the land lies there. */ lift: heightAt,
    screen(x, y, z) { hit.set(x, y, z).project(camera); return { x: (hit.x + 1) / 2 * w, y: (1 - hit.y) / 2 * h, ahead: hit.z < 1 }; },
    /** Finger or mouse moved by dx, dy pixels: the land follows it. */
    drag(dx, dy) { free(); const k = cur.dist * Math.tan(camera.fov * Math.PI / 360) * 2 / h, s = Math.sin(cur.yaw), c = Math.cos(cur.yaw), f = dy * k / Math.sin(pitch(cur.dist)); want.x -= dx * k * c + f * s; want.z -= -dx * k * s + f * c; bound(); cur.x = want.x; cur.z = want.z; },
    zoom(k, x, y) { free(); const p = x == null ? null : eye.ground(x, y), d0 = want.dist; want.dist *= k; bound(); if (p) { const q = 1 - want.dist / d0; want.x += (p.x - want.x) * q; want.z += (p.y - want.z) * q; bound(); } },
    /** Walks round the spot under a pixel, or round the middle of the picture; at once = with the fingers, not after them. */
    turn(a, x, y, atOnce = false) { free(); const p = (x == null ? null : eye.ground(x, y)) || { x: want.x, y: want.z }, c = Math.cos(a), s = Math.sin(a), dx = want.x - p.x, dz = want.z - p.y; want.x = p.x + dx * c + dz * s; want.z = p.y + dz * c - dx * s; want.yaw += a; bound(); if (atOnce) { cur.x = want.x; cur.z = want.z; cur.yaw = want.yaw; } },
    /** How far the view is turned away from the usual one, and back again. */
    get turned() { const d = want.yaw - NORTH; return d - Math.round(d / 6.2831853) * 6.2831853; }, straight() { const t = eye.turned; if (t) eye.turn(-t); },
    push(dx, dy, dt) { free(); const v = cur.dist * dt * 0.9, s = Math.sin(cur.yaw), c = Math.cos(cur.yaw); want.x += (dx * c + dy * s) * v; want.z += (-dx * s + dy * c) * v; bound(); },
    jump(x, z, dist, yaw) { free(); foot = null; want.x = x; want.z = z; if (dist) want.dist = dist; if (yaw != null) want.yaw = yaw; bound(); Object.assign(cur, want); }, glide(x, z) { free(); want.x = x; want.z = z; bound(); },
    update(dt) { const k = 1 - Math.exp(-dt * 16); for (const f of ['x', 'z', 'dist', 'yaw']) if (shot) cur[f] = want[f] = shot[f]; else cur[f] += (want[f] - cur[f]) * k; shake *= Math.exp(-dt * 7); const n = Math.max(0.5, (cur.dist - 40) * 0.2), f = Math.max(220, cur.dist * 1.2 + N); if (Math.abs(camera.near - n) > n * 0.05) { camera.near = n; camera.far = f; camera.updateProjectionMatrix(); } const p = pitch(cur.dist), c = Math.cos(p) * cur.dist; const wide = whole && !shot, a = wide ? all() : 0, off = wide ? 0.5 * N * N * Math.cos(p) / cur.dist * clamp((cur.dist / a - 0.6) / 0.4, 0, 1) : 0; /* the near half of the land looks larger: so the middle of the picture comes nearer */ { const s = stands(); foot = foot === null ? s : foot + (s - foot) * (1 - Math.exp(-dt * 5)); } at.set(cur.x + Math.sin(cur.yaw) * off, foot, cur.z + Math.cos(cur.yaw) * off); camera.position.set(at.x + Math.sin(cur.yaw) * c, at.y + Math.sin(p) * cur.dist, at.z + Math.cos(cur.yaw) * c); if (camera.position.x > 0 && camera.position.z > 0 && camera.position.x < N && camera.position.z < N) camera.position.y = Math.max(camera.position.y, on(camera.position.x, camera.position.z) + 1.5); if (shake > 0.002) { camera.position.x += (Math.random() - 0.5) * shake; camera.position.y += (Math.random() - 0.5) * shake; } camera.lookAt(at); camera.updateMatrixWorld(); },
  };
  return eye;
}
