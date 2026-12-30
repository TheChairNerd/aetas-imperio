// The paint of a land. One picture, two dots a tile, says for every spot how it is worn: bare earth, loose stones, light or dark, crusted or damp. The ground, the
// cliffs, the grass, the stones that lie about and the plants all read the same picture, so that everything belongs together: stones lie where the ground
// is stony, the foot of a rock is dusted with the earth in front of it, grass thins out where the earth shows. It follows the land: rubble below cliffs, damp
// ground along water, long streaks drawn by wind and rain.
import * as THREE from 'three/webgpu';
import { texture, vec3, mix, smoothstep, vec2, positionWorld } from 'three/tsl';
import { T, abyss, K } from '../sim/map.js';
import { TEX, GROUND } from './textures.js';

/** What a climate makes of it. dust, stone: the colour of dry earth and of gravel; bare: how much of the ground is worn, stony: how much gravel lies about; rich: how far light and dark differ. */
export const EARTH = {
  '': { dust: [0.70, 0.69, 0.63], stone: [0.78, 0.76, 0.70], bare: 0.62, stony: 0.16, rich: 0.75 }, south: { dust: [1.00, 0.95, 0.85], stone: [1.04, 0.95, 0.80], bare: 0.85, stony: 0.34, rich: 0.95 }, desert: { dust: [1.16, 1.13, 1.09], stone: [1.10, 1.01, 0.90], bare: 1, stony: 0.42, rich: 1.2 }, steppe: { dust: [0.97, 0.90, 0.77], stone: [0.98, 0.88, 0.72], bare: 0.85, stony: 0.32, rich: 0.95 },
  tropic: { dust: [0.82, 0.66, 0.50], stone: [0.72, 0.70, 0.64], bare: 0.40, stony: 0.10, rich: 0.75 },
  jungle: { dust: [0.55, 0.51, 0.43], stone: [0.58, 0.58, 0.50], bare: 0.42, stony: 0.10, rich: 0.7 }, marsh: { dust: [0.49, 0.47, 0.39], stone: [0.58, 0.57, 0.48], bare: 0.40, stony: 0.08, rich: 0.7 }, north: { dust: [0.65, 0.66, 0.64], stone: [0.82, 0.84, 0.86], bare: 0.60, stony: 0.36, rich: 0.8 },
};
const hash = (x, y, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }, ease = (t) => t * t * (3 - 2 * t), step = (a, b, v) => ease(Math.min(1, Math.max(0, (v - a) / (b - a))));
const soft = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), u = ease(x - i), v = ease(y - j); return ((hash(i, j, s) * (1 - u) + hash(i + 1, j, s) * u) * (1 - v) + (hash(i, j + 1, s) * (1 - u) + hash(i + 1, j + 1, s) * u) * v) * 2 - 1; }, layers = (x, y, s) => soft(x, y, s) * 0.55 + soft(x * 2.1 + 7, y * 2.1, s + 1) * 0.28 + soft(x * 4.3, y * 4.3 + 3, s + 2) * 0.17;

export function createPaint(S) {
  const N = S.N, FINE = 2, W = N * FINE, px = new Uint8Array(W * W * 4), tex = new THREE.DataTexture(px, W, W), air = EARTH[S.air] || EARTH['']; tex.wrapS = tex.wrapT = THREE.MirroredRepeatWrapping; tex.magFilter = tex.minFilter = THREE.LinearFilter;
  /** How many tiles it is from everywhere to the next tile of a kind; never more than nine. */
  const far = (is) => { const d = new Float32Array(N * N), D = 1.4142; for (let k = 0; k < N * N; k++) d[k] = is(k) ? 0 : 9; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = y * N + x; if (x) d[k] = Math.min(d[k], d[k - 1] + 1); if (y) { d[k] = Math.min(d[k], d[k - N] + 1); if (x) d[k] = Math.min(d[k], d[k - N - 1] + D); if (x < N - 1) d[k] = Math.min(d[k], d[k - N + 1] + D); } } for (let y = N - 1; y >= 0; y--) for (let x = N - 1; x >= 0; x--) { const k = y * N + x; if (x < N - 1) d[k] = Math.min(d[k], d[k + 1] + 1); if (y < N - 1) { d[k] = Math.min(d[k], d[k + N] + 1); if (x < N - 1) d[k] = Math.min(d[k], d[k + N + 1] + D); if (x) d[k] = Math.min(d[k], d[k + N - 1] + D); } } return d; };
  const read = (d, x, y) => { const u = Math.min(N - 1.001, Math.max(0, x - 0.5)), v = Math.min(N - 1.001, Math.max(0, y - 0.5)), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * N + i; return (d[k] * (1 - a) + d[k + 1] * a) * (1 - b) + (d[k + N] * (1 - a) + d[k + N + 1] * a) * b; };
  const shift = ((S.seed || 1) * 37) % 997, C = Math.cos(0.42), Z = Math.sin(0.42);
  function fill(x0 = 0, y0 = 0, x1 = N, y1 = N) {
    const rock = far((k) => S.terrain[k] === T.ROCK), wet = far((k) => { const t = S.terrain[k]; return t === T.RIVER || abyss(t) || t === T.FORD || t === T.REEDS || t === T.MARSH; }), wood = far((k) => S.nodeK[k] === K.TREE), a0 = Math.max(0, x0 * FINE), b0 = Math.max(0, y0 * FINE), a1 = Math.min(W, x1 * FINE), b1 = Math.min(W, y1 * FINE);
    for (let b = b0; b < b1; b++) for (let a = a0; a < a1; a++) {
      const x = (a + 0.5) / FINE, y = (b + 0.5) / FINE, X = x + shift, Y = y + shift * 0.7, u = X + soft(X * 0.10, Y * 0.10, 1) * 5 + soft(X * 0.31, Y * 0.31, 2) * 1.3, v = Y + soft(X * 0.10, Y * 0.10, 3) * 5 + soft(X * 0.31, Y * 0.31, 4) * 1.3, big = layers(u * 0.052, v * 0.052, 10), mid = layers(u * 0.17, v * 0.17, 20), fine = layers(X * 0.62, Y * 0.62, 30);
      const along = u * C + v * Z, over = v * C - u * Z, streak = soft(along * 0.075, over * 0.62, 40) * 0.6 + soft(along * 0.15, over * 1.35, 41) * 0.4, r = read(rock, x, y), w = read(wet, x, y), t = read(wood, x, y);
      const rubble = step(3.0, 0.5, r + mid * 1.3 + fine * 0.8), stony = Math.max(rubble, step(0.30, 0.62, mid * 0.75 + fine * 0.35 + big * 0.35) * air.stony * 1.5 * step(0.5, 2.5, w)), bare = Math.max(rubble * 0.9, step(0.16, 0.58, big * 0.62 + mid * 0.55 + streak * 0.22) * air.bare), light = 0.5 + big * 0.42 + streak * 0.26 + mid * 0.20 - step(2.2, 0.6, w) * 0.16 - step(1.8, 0.4, t) * 0.12, crust = Math.max(step(0.22, 0.60, -big * 0.55 + layers(u * 0.11, v * 0.11, 50) * 0.7 + fine * 0.2), step(2.4, 0.5, w + fine) * 0.7);
      const q = (b * W + a) * 4; px[q] = 255 * Math.min(1, bare); px[q + 1] = 255 * Math.min(1, stony); px[q + 2] = 255 * Math.min(1, Math.max(0, light)); px[q + 3] = 255 * Math.min(1, crust);
    }
    tex.needsUpdate = true;
  } fill();
  return { tex, air, fill, /** The paint under one spot: 0 bare, 1 stony, 2 light, 3 crusted; from 0 to 1. */ at: (x, y, i) => px[(Math.min(W - 1, Math.max(0, (y * FINE) | 0)) * W + Math.min(W - 1, Math.max(0, (x * FINE) | 0))) * 4 + i] / 255, dispose() { tex.dispose(); } };
}

/** The same dry earth for the ground, for the foot of the cliffs and for their flat tops. */
export function earthen(C, paint) {
  const p = positionWorld.xz, { n } = C, { air } = paint, mark = texture(paint.tex, p.div(C.N)), grain = n(p.mul(0.83).add(vec2(0.37, 0.11))), mid = n(p.mul(0.17)), G4 = (k, q) => texture(TEX.ground, q).depth(k), G = (k, q) => G4(k, q).rgb, uvA = p.mul(0.21), uvB = vec2(p.x.mul(0.8).sub(p.y.mul(0.6)), p.x.mul(0.6).add(p.y.mul(0.8))).mul(0.29);
  const light = mark.b.add(mid.a.sub(0.5).mul(0.30)), r = air.rich, tone = mix(vec3(1 - 0.34 * r, 1 - 0.37 * r, 1 - 0.38 * r), vec3(1 + 0.17 * r, 1 + 0.15 * r, 1 + 0.10 * r), smoothstep(0.12, 0.88, light)), rust = mix(vec3(1), vec3(1.03, 0.94, 0.85), smoothstep(0.42, 0.74, mid.r.mul(0.6).add(grain.a.mul(0.4))).mul(0.55 * r));
  const crusted = smoothstep(0.38, 0.62, mark.a.add(grain.r.sub(0.5).mul(0.55)).add(mid.a.sub(0.5).mul(0.35))), dustA = G4(GROUND.dust, uvA), stoneA = G4(GROUND.scree, uvB), dust = mix(dustA.rgb, G(GROUND.sand, uvB).mul(0.55).add(G(GROUND.dust, uvB.mul(0.37)).mul(0.45)), smoothstep(0.42, 0.66, light.add(grain.r.sub(0.5).mul(0.4))).mul(0.55)).mul(vec3(...air.dust)).mul(tone).mul(rust).mul(mix(vec3(1), vec3(0.80, 0.75, 0.70), crusted.mul(0.75))), stones = stoneA.rgb.mul(vec3(...air.stone)).mul(tone);
  return { mark, tone, light, crusted, dust, stones, /* how high the points of both stand */ dustH: dustA.a, stonesH: stoneA.a, uvA, uvB };
}
