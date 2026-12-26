// The drawing machine, the sun and the eye. WebGPU where the browser gives it (https or localhost), WebGL 2 everywhere else.
import * as THREE from 'three/webgpu';

const ua = typeof navigator === 'undefined' ? '' : navigator.userAgent, query = new URLSearchParams(typeof location === 'undefined' ? '' : location.search);
export const DEVICE = { touch: typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches, phone: /iPhone|Android.*Mobile/.test(ua) || (typeof screen !== 'undefined' && Math.min(screen.width, screen.height) < 500), 
  /** Safari, and every browser on an iPhone or iPad: its WebGPU loses the device or stays black in scenes with many copies of a model (WebKit bugs 302711, 303203, 315186). */
  safari: /iPhone|iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) || (/Safari\//.test(ua) && !/Chrome|Chromium|Edg|Android/.test(ua)) };
export function quality(choice = query.get('q') || localStorage.getItem('hm-look') || 'auto') {
  const level = choice === 'auto' ? (DEVICE.phone ? 'low' : DEVICE.touch ? 'mid' : 'high') : choice;
  return { level, fine: level !== 'low', ratio: { low: 1.25, mid: 1.6, high: 2 }[level] || 1.6, shadow: { low: 1024, mid: 2048, high: 3072 }[level] || 2048, msaa: level !== 'low' };
}
let shared = null;
/** One renderer for the whole visit: browsers allow only a few. */
export async function createStage(canvas, Q) {
  if (shared) return shared; const gl = DEVICE.safari || query.has('gl'), renderer = new THREE.WebGPURenderer({ canvas, antialias: Q.msaa, forceWebGL: gl, powerPreference: 'high-performance' }); await renderer.init();
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  let ratio = Math.min(devicePixelRatio || 1, Q.ratio), w = 1, h = 1, slow = 0, calm = 0, tried = [], floor = 25; const top = ratio, stage = {
    renderer, Q, kind: renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL 2', get size() { return [w, h]; }, get ratio() { return ratio; }, onsize: null,
    fit() { const r = canvas.parentElement.getBoundingClientRect(); w = Math.max(1, r.width | 0); h = Math.max(1, r.height | 0); renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); canvas.style.width = canvas.style.height = '100%'; stage.onsize?.(w, h); },
    /** Fewer pixels when the device cannot keep up, more again when it is calm. */
    pace(ms) { if (document.hidden || ms > 400) return; slow = slow * 0.95 + ms * 0.05; if (slow > floor && ratio > 0.75 && ++calm > 60) { calm = 0; tried.push(slow); if (tried.length > 2 && slow > tried[0] * 0.93) { floor = slow * 1.35; ratio = top; /* it is the screen that is slow, not the drawing: take the sharp picture back */ } else ratio = Math.max(0.75, ratio * 0.88); stage.fit(); } else if (slow < 17.5 && ratio < top && ++calm > 600) { ratio = Math.min(top, ratio * 1.08); calm = 0; stage.fit(); } }, get ms() { return slow; },
  };
  addEventListener('resize', () => stage.fit()); stage.fit(); return (shared = stage);
}

export function createScene(stage, N) {
  const scene = new THREE.Scene(), sky = new THREE.Color('#9fb4c4'); scene.background = new THREE.Color('#0b0d11'); const hemi = new THREE.HemisphereLight('#c3d8ee', '#7a6748', 1.15), sun = new THREE.DirectionalLight('#ffe2b8', 3.3); scene.add(hemi, sun, sun.target); sun.castShadow = true; sun.shadow.mapSize.setScalar(stage.Q.shadow); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
  const dir = new THREE.Vector3(-0.55, 0.78, 0.36).normalize(), q = new THREE.Vector3(), warm = new THREE.Color(), SUN = ['#ffe6bf', '#fff0d2', '#ffcf94', '#dfe8ff'], POW = [3.2, 3.6, 3.1, 2.5], HEM = [1.45, 1.4, 1.35, 1.6];
  return {
    scene, sun, hemi, sky,
    /** year = 0..4, spring to winter */
    update(at, dist, year) {
      const a = Math.floor(year) % 4, b = (a + 1) % 4, t = THREE.MathUtils.smoothstep(year % 1, 0.75, 1); sun.color.set(SUN[a]).lerp(warm.set(SUN[b]), t); sun.intensity = POW[a] + (POW[b] - POW[a]) * t; hemi.intensity = HEM[a] + (HEM[b] - HEM[a]) * t;
      const r = Math.min(34, dist * 0.78 + 3), cam = sun.shadow.camera; if (Math.abs(cam.right - r) > 0.5) { cam.left = cam.bottom = -r; cam.right = cam.top = r; cam.near = 1; cam.far = 90; cam.updateProjectionMatrix(); }
      const texel = 2 * cam.right / sun.shadow.mapSize.x; q.copy(at); q.x = Math.round(q.x / texel) * texel; q.z = Math.round(q.z / texel) * texel; sun.target.position.copy(q); sun.position.copy(q).addScaledVector(dir, 42);
    },
  };
}

export function createEye(N, heightAt) {
  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 220), at = new THREE.Vector3(N / 2, 0, N / 2), want = { x: N / 2, z: N / 2, dist: 24, yaw: Math.PI / 4 }, cur = { ...want }, ray = new THREE.Raycaster(), v2 = new THREE.Vector2(), hit = new THREE.Vector3(), clamp = THREE.MathUtils.clamp, NORTH = Math.PI / 4; let w = 1, h = 1, shake = 0, far = 40;
  const pitch = (d) => THREE.MathUtils.lerp(0.56, 0.82, clamp((d - 8) / 20, 0, 1)), bound = () => { want.x = clamp(want.x, 2, N - 2); want.z = clamp(want.z, 2, N - 1); want.dist = clamp(want.dist, 8, far); };
  const eye = {
    camera, at, want, cur, bound, get dist() { return cur.dist; }, /** Pixels that one tile takes on the screen. */ get tile() { return h / (2 * cur.dist * Math.tan(camera.fov * Math.PI / 360)); }, get yaw() { return cur.yaw; }, shake(v) { shake = Math.max(shake, v); }, set far(v) { far = v; },
    resize(a, b) { w = a; h = b; camera.aspect = w / h; camera.fov = w < h ? 44 : 30; camera.updateProjectionMatrix(); },
    /** The spot on the land under a pixel; lift = that many tiles above the land. */
    ground(x, y, lift = 0) { v2.set(x / w * 2 - 1, 1 - y / h * 2); ray.setFromCamera(v2, camera); const o = ray.ray.origin, d = ray.ray.direction; if (d.y > -0.02) return null; let g = 0.6 + lift; for (let i = 0; i < 6; i++) { hit.copy(o).addScaledVector(d, (g - o.y) / d.y); g = lift + heightAt(clamp(hit.x, 0, N), clamp(hit.z, 0, N)); } return { x: hit.x, y: hit.z }; },
    screen(x, y, z) { hit.set(x, y, z).project(camera); return { x: (hit.x + 1) / 2 * w, y: (1 - hit.y) / 2 * h, ahead: hit.z < 1 }; },
    /** Finger or mouse moved by dx, dy pixels: the land follows it. */
    drag(dx, dy) { const k = cur.dist * Math.tan(camera.fov * Math.PI / 360) * 2 / h, s = Math.sin(cur.yaw), c = Math.cos(cur.yaw), f = dy * k / Math.sin(pitch(cur.dist)); want.x -= dx * k * c + f * s; want.z -= -dx * k * s + f * c; bound(); cur.x = want.x; cur.z = want.z; },
    zoom(k, x, y) { const p = x == null ? null : eye.ground(x, y), d0 = want.dist; want.dist *= k; bound(); if (p) { const q = 1 - want.dist / d0; want.x += (p.x - want.x) * q; want.z += (p.y - want.z) * q; bound(); } },
    /** Walks round the spot under a pixel, or round the middle of the picture; at once = with the fingers, not after them. */
    turn(a, x, y, atOnce = false) { const p = (x == null ? null : eye.ground(x, y)) || { x: want.x, y: want.z }, c = Math.cos(a), s = Math.sin(a), dx = want.x - p.x, dz = want.z - p.y; want.x = p.x + dx * c + dz * s; want.z = p.y + dz * c - dx * s; want.yaw += a; bound(); if (atOnce) { cur.x = want.x; cur.z = want.z; cur.yaw = want.yaw; } },
    /** How far the view is turned away from the usual one, and back again. */
    get turned() { const d = want.yaw - NORTH; return d - Math.round(d / 6.2831853) * 6.2831853; }, straight() { const t = eye.turned; if (t) eye.turn(-t); },
    push(dx, dy, dt) { const v = cur.dist * dt * 0.9, s = Math.sin(cur.yaw), c = Math.cos(cur.yaw); want.x += (dx * c + dy * s) * v; want.z += (-dx * s + dy * c) * v; bound(); },
    jump(x, z, dist) { want.x = x; want.z = z; if (dist) want.dist = dist; bound(); Object.assign(cur, want); }, glide(x, z) { want.x = x; want.z = z; bound(); },
    update(dt) { const k = 1 - Math.exp(-dt * 16); for (const f of ['x', 'z', 'dist', 'yaw']) cur[f] += (want[f] - cur[f]) * k; shake *= Math.exp(-dt * 7); const p = pitch(cur.dist), c = Math.cos(p) * cur.dist; at.set(cur.x, heightAt(cur.x, cur.z) * 0.5 + 0.2, cur.z); camera.position.set(at.x + Math.sin(cur.yaw) * c, at.y + Math.sin(p) * cur.dist, at.z + Math.cos(cur.yaw) * c); if (shake > 0.002) { camera.position.x += (Math.random() - 0.5) * shake; camera.position.y += (Math.random() - 0.5) * shake; } camera.lookAt(at); camera.updateMatrixWorld(); },
  };
  return eye;
}
