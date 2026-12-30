// What every material of the match shares: the time, the season, the veil over unseen land, and one tileable noise picture.
import * as THREE from 'three/webgpu';
import { uniform, texture, positionWorld, normalWorld, vec2, vec3, vec4, float, mix, smoothstep, max, abs, length, varying } from 'three/tsl';
import { outward } from './flat.js';

export const TEAM = ['#2f5fae', '#b3332a', '#d29a2c', '#2f8a52', '#7a4aa8', '#cf6c2a', '#2f95a3', '#cfcabd', '#ec8fce', '#26282d', '#a8d83a', '#8ec4f2', '#6a4022', '#7a1550', '#1b2068', '#cb2ba6'].map((c) => new THREE.Color(c));
/** The horde of a game type belongs to nobody: it is as dark as the night. */ TEAM[-2] = new THREE.Color('#1c1a22'); export { TEAM_CSS } from '../ui/colours.js';

let noiseTex = null;
/** r = soft clouds, g = fine grain, b = cracks between cells, a = middle size. Repeats without a seam. */
export function noisePicture() {
  if (noiseTex) return noiseTex; const S = 256, px = new Uint8Array(S * S * 4), rnd = (x, y, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const val = (x, y, f, s) => { const X = x / S * f, Y = y / S * f, i = Math.floor(X), j = Math.floor(Y), u = X - i, v = Y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), q = (p, r) => rnd((p + f) % f, (r + f) % f, s); return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; };
  const fbm = (x, y, f, o, s) => { let v = 0, k = 0.5, t = 0; for (let i = 0; i < o; i++) { v += val(x, y, f << i, s + i) * k; t += k; k *= 0.5; } return v / t; };
  const C = 14, cells = []; for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) cells.push([(i + rnd(i, j, 7)) / C, (j + rnd(i, j, 8)) / C]);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let d1 = 9, d2 = 9; const ci = Math.floor(x / S * C), cj = Math.floor(y / S * C); for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const c = cells[((cj + j + C) % C) * C + (ci + i + C) % C]; let dx = Math.abs(c[0] - x / S), dy = Math.abs(c[1] - y / S); dx = Math.min(dx, 1 - dx); dy = Math.min(dy, 1 - dy); const d = Math.hypot(dx, dy) * C; if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
    const k = (y * S + x) * 4; px[k] = fbm(x, y, 4, 5, 1) * 255; px[k + 1] = fbm(x, y, 48, 2, 20) * 255; px[k + 2] = Math.min(1, (d2 - d1) * 2.2) * 255; px[k + 3] = fbm(x, y, 12, 4, 40) * 255;
  }
  noiseTex = new THREE.DataTexture(px, S, S); noiseTex.wrapS = noiseTex.wrapT = THREE.RepeatWrapping; noiseTex.magFilter = THREE.LinearFilter; noiseTex.minFilter = THREE.LinearMipmapLinearFilter; noiseTex.generateMipmaps = true; noiseTex.anisotropy = 4; noiseTex.needsUpdate = true; return noiseTex;
}

/** Takes the poison out of a green: grass and leaves are olive in life, never emerald. keep: how much of the old colour stays */
export const tame = (c, keep = 0.6) => { const v = vec3(c); return mix(vec3(v.dot(vec3(0.30, 0.59, 0.11))).mul(vec3(0.99, 1.06, 0.50)), v, keep); };

export function createShared(N, clouds = false, least = false, flat = false) {
  const U = { time: uniform(0), snow: uniform(0), ice: uniform(0), autumn: uniform(0), bare: uniform(0), lush: uniform(0.6), bloom: uniform(0), grow: uniform(0.5), size: uniform(N), sky: uniform(new THREE.Color(0.35, 0.4, 0.45)), sun: uniform(new THREE.Color(1, 0.9, 0.7)),
    // what the pointer is over, and what was just ordered: a place on the land (x, z), how wide, and how strong; then its colour and the height of its foot
    over: uniform(new THREE.Vector4(0, 0, 1, 0)), overC: uniform(new THREE.Vector4(1, 1, 1, 0)), aim: uniform(new THREE.Vector4(0, 0, 1, 0)), aimC: uniform(new THREE.Vector4(1, 1, 1, 0)) };
  const seen = new Uint8Array(N * N).fill(0), veilTex = new THREE.DataTexture(seen, N, N, THREE.RedFormat); veilTex.magFilter = veilTex.minFilter = THREE.LinearFilter; veilTex.needsUpdate = true;
  const noise = noisePicture(), n = (p) => texture(noise, p);
  /** 0 = never seen, about a half = seen before, 1 = in sight. */
  const veil = () => smoothstep(0.02, 1, texture(veilTex, positionWorld.xz.div(U.size)).r);
  /** Lights up one thing: strongly above its foot, faintly on the ground round it. A width below zero means a square, for buildings. */
  const lit = (c, at, col) => { const d = abs(positionWorld.xz.sub(at.xy)), far = at.z.lessThan(0).select(max(d.x, d.y).div(at.z.abs()), length(d).div(at.z.abs())), k = smoothstep(1.12, 0.86, far).mul(at.w).mul(smoothstep(0.03, 0.30, positionWorld.y.sub(col.w)).mul(0.85).add(0.15)); return vec3(c).mul(col.xyz.mul(k).mul(1.5).add(1)).add(col.xyz.mul(k).mul(0.055)); };
  /** Shadows of clouds that drift over the land. */
  const drift = (c) => { if (!clouds) return vec3(c); const k = smoothstep(0.50, 0.66, n(positionWorld.xz.mul(0.0105).add(U.time.mul(vec2(0.0021, 0.0013)))).r); return vec3(c).mul(mix(vec3(1), vec3(0.66, 0.72, 0.82), k)); };
  const shade = (raw) => { const c0 = drift(raw), c = lit(lit(c0, U.over, U.overC), U.aim, U.aimC), v = veil(), dim = vec3(c).dot(vec3(0.3, 0.59, 0.11)); return mix(vec3(0.012, 0.014, 0.018), mix(vec3(dim).mul(vec3(0.42, 0.45, 0.52)), vec3(c), smoothstep(0.45, 0.95, v)), smoothstep(0.0, 0.42, v)); };
  /** Lays snow on whatever faces the sky. */
  const snowed = (c, k = 1, sharp = 0.35, up = normalWorld.y) => { const m = least ? float(0.5) : n(positionWorld.xz.mul(0.23)).a, lie = smoothstep(float(0.98).sub(U.snow.mul(0.95)), float(0.98).sub(U.snow.mul(0.95)).add(sharp), float(up).mul(0.72).add(m.mul(0.42))); return mix(vec3(c), mix(vec3(0.34, 0.41, 0.54), vec3(0.58, 0.63, 0.71), smoothstep(0.25, 0.7, m)), lie.mul(k).mul(smoothstep(0.02, 0.42, up)).mul(m.mul(0.35).add(0.74)).mul(smoothstep(0.02, 0.2, U.snow))); };
  if (!flat) return { N, U, seen, veilTex, n, calm: n, noise, veil, shade, snowed };
  // Without shading (flat.js) all of this is worked out at the corners, and the pixels only mix: how far a place is seen, what is lit up, where snow lies.
  const seenAt = smoothstep(0.02, 1, texture(veilTex, positionWorld.xz.div(U.size)).r), both = vec2(smoothstep(0.45, 0.95, seenAt), smoothstep(0.0, 0.42, seenAt)), corners = varying(both), near = (at, col) => { const d = abs(positionWorld.xz.sub(at.xy)), far = at.z.lessThan(0).select(max(d.x, d.y).div(at.z.abs()), length(d).div(at.z.abs())); return col.xyz.mul(smoothstep(1.12, 0.86, far).mul(at.w).mul(smoothstep(0.03, 0.30, positionWorld.y.sub(col.w)).mul(0.85).add(0.15)).mul(1.5)); }, glow = varying(near(U.over, U.overC).add(near(U.aim, U.aimC)));
  /** lit: can it be lit up? wide: it has so few corners that every pixel has to ask, as the sea does. */
  const dyed = (raw, lit = true, wide = false) => { const look = wide ? both : corners; let c = vec3(raw); if (lit) c = c.mul(glow.add(1)).add(glow.mul(0.036)); return mix(vec3(0.012, 0.014, 0.018), mix(vec3(c.dot(vec3(0.3, 0.59, 0.11))).mul(vec3(0.42, 0.45, 0.52)), c, look.x), look.y); };
  const lies = (up) => smoothstep(float(0.98).sub(U.snow.mul(0.95)), float(1.33).sub(U.snow.mul(0.95)), float(up).mul(0.72).add(0.23)).mul(smoothstep(0.02, 0.42, up)).mul(0.92).mul(smoothstep(0.02, 0.2, U.snow)), usual = varying(lies(outward.y));
  return { N, U, seen, veilTex, n, /** Where a grain is not worth a look at a picture. */ calm: () => vec4(0.42), noise, veil: () => varying(seenAt), shade: dyed, snowed: (c, k = 1, sharp = 0.35, up = null) => mix(vec3(c), vec3(0.50, 0.55, 0.64), (up === null ? usual : lies(up)).mul(k)) };
}
