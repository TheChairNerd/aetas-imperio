// Where the land ends one sees what it is made of, as if it had been cut with a spade: turf, dark earth with roots, clay, a seam of gravel, sand, and under it all
// the old rock in tilted beds. The upper layers follow the ground above them, the rock lies as it always lay. Where a river or the sea is cut, one looks into the water.
import * as THREE from 'three/webgpu';
import { attribute, texture, positionWorld, normalWorldGeometry, transformNormalToView, vec2, vec3, float, mix, smoothstep, abs, exp, floor, fract, min } from 'three/tsl';
import { noise } from '../sim/rng.js';
import { TEX, GROUND } from './textures.js';
import { WATER, kindOf } from './water.js';
import { plainly, tone } from './plain.js';
/** How deep the cut goes, in tiles; further where very deep water is cut. */
export const DEEP = 8.4;
const ROWS = { least: [0, 0.16, 0.8, 2.4, 5, DEEP], low: [0, 0.14, 0.5, 1.2, 2.0, 3.1, 4.6, 6.2, DEEP], mid: [0, 0.10, 0.28, 0.6, 1.0, 1.4, 1.8, 2.3, 2.9, 3.6, 4.4, 5.4, 6.8, DEEP], high: [0, 0.07, 0.16, 0.30, 0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.0, 2.3, 2.6, 2.9, 3.25, 3.6, 4.0, 4.4, 4.9, 5.5, 6.2, 7.2, DEEP] };
/** What lies under each climate. soil, clay, gravel, sand: how the photographed grounds are tinted; rock: the three stones its beds change between. */
const UNDER = {
  '': { soil: [0.62, 0.52, 0.42], clay: [1.02, 0.74, 0.48], gravel: [0.92, 0.88, 0.80], sand: [0.92, 0.82, 0.66], rock: [[0.30, 0.27, 0.23], [0.20, 0.19, 0.18], [0.37, 0.31, 0.23]] },
  south: { soil: [0.86, 0.62, 0.44], clay: [1.20, 0.78, 0.50], gravel: [1.06, 0.98, 0.82], sand: [1.05, 0.92, 0.70], rock: [[0.46, 0.40, 0.30], [0.34, 0.28, 0.21], [0.55, 0.48, 0.36]] },
  desert: { soil: [1.45, 1.10, 0.78], clay: [1.30, 0.86, 0.54], gravel: [1.12, 0.92, 0.70], sand: [1.10, 0.84, 0.56], rock: [[0.46, 0.24, 0.13], [0.34, 0.15, 0.08], [0.56, 0.36, 0.21]] },
  steppe: { soil: [0.80, 0.62, 0.42], clay: [1.16, 0.86, 0.52], gravel: [1.00, 0.88, 0.68], sand: [1.04, 0.86, 0.58], rock: [[0.38, 0.29, 0.19], [0.27, 0.20, 0.14], [0.47, 0.37, 0.24]] },
  jungle: { soil: [0.50, 0.38, 0.28], clay: [1.25, 0.56, 0.30], gravel: [0.86, 0.66, 0.50], sand: [1.00, 0.62, 0.38], rock: [[0.22, 0.21, 0.18], [0.14, 0.14, 0.13], [0.28, 0.24, 0.18]] },
  tropic: { soil: [0.60, 0.44, 0.32], clay: [1.30, 0.62, 0.34], gravel: [1.02, 0.92, 0.78], sand: [1.16, 1.04, 0.86], rock: [[0.26, 0.23, 0.21], [0.15, 0.14, 0.14], [0.36, 0.30, 0.25]] },
  marsh: { soil: [0.34, 0.28, 0.21], clay: [0.60, 0.50, 0.36], gravel: [0.70, 0.66, 0.54], sand: [0.72, 0.66, 0.50], rock: [[0.22, 0.21, 0.18], [0.16, 0.16, 0.14], [0.27, 0.25, 0.20]] },
  north: { soil: [0.46, 0.40, 0.36], clay: [0.80, 0.70, 0.58], gravel: [0.94, 0.96, 0.98], sand: [0.78, 0.76, 0.70], rock: [[0.24, 0.25, 0.27], [0.15, 0.16, 0.18], [0.32, 0.32, 0.33]] },
};

function earthMaterial(C, Q, N, air, ground, turf) {
  if (Q.plain) return plainly(C, new THREE.MeshLambertNodeMaterial(), tone('earth'), normalWorldGeometry, false);
  const { U, calm: n, shade } = C, K = UNDER[air] || UNDER[''], m = new THREE.MeshLambertNodeMaterial(), p = positionWorld, along = p.x.add(p.z), q = vec2(along, p.y), v = (c) => vec3(...c), least = Q.least;
  const wave = n(vec2(along.mul(0.027), 0.17)), swell = n(vec2(along.mul(0.11), 0.61)), grit = n(q.mul(0.47)), mark = texture(ground, p.xz.div(N)), bare = smoothstep(0.55, 0.85, mark.r), stony = smoothstep(0.45, 0.8, mark.g);
  const photo = (k, size, c, own) => (least ? v(own).mul(grit.g.mul(0.9).add(0.55)) : texture(TEX.ground, q.mul(size)).depth(k).rgb).mul(v(c)), grey = (c) => vec3(c.dot(vec3(0.3, 0.59, 0.11)));
  // Under bare rock the old stone comes up to the light; under a beach the sand does.
  const d = attribute('aDeep', 'float').add(stony.mul(2.6)), at = (deep, wob, soft = 0.035) => smoothstep(deep - soft, deep + soft, d.add(wob)), jag = grit.r.sub(0.5).mul(0.22).add(grit.a.sub(0.5).mul(0.10));
  const sand = photo(GROUND.sand, 0.31, K.sand, [0.44, 0.32, 0.17]).mul(smoothstep(0.35, 0.65, n(vec2(along.mul(0.05), p.y.mul(0.9).add(swell.r))).g).mul(0.34).add(0.78)), soil = photo(GROUND.earth, 0.42, K.soil, [0.21, 0.14, 0.08]), roots = smoothstep(0.035, 0.0, abs(n(vec2(along.mul(0.75).add(grit.a.mul(0.035)), p.y.mul(0.10))).r.sub(0.5))).mul(smoothstep(1.0, 0.2, d));
  const clay = photo(GROUND.dust, 0.27, K.clay, [0.32, 0.22, 0.13]).mul(0.62).mul(smoothstep(0.3, 0.7, n(q.mul(vec2(0.09, 0.4))).r).mul(0.35).add(0.80)), gravel = photo(GROUND.scree, 0.62, K.gravel, [0.29, 0.24, 0.18]).mul(1.05);
  // The beds of the rock: each of its own stone and thickness, tilted, folded a little, with dark joints between them and cracks across.
  const h = p.y.add(along.mul(0.035)).add(wave.g.mul(1.15)).add(swell.g.mul(0.20)).mul(1.35), bed = floor(h), f = fract(h), who = n(vec2(bed.mul(0.137), 0.43)), joint = smoothstep(0.0, 0.07, min(f, f.oneMinus())), half = smoothstep(0.42, 0.5, f).mul(smoothstep(0.58, 0.5, f)).mul(step2(who.a)), crack = smoothstep(0.030, 0.0, abs(n(vec2(along.mul(0.26).add(who.g.mul(7)), bed.mul(0.31).add(p.y.mul(0.06)))).r.sub(0.5))), fine = smoothstep(0.35, 0.65, n(vec2(along.mul(0.035), h.mul(0.85))).r);
  const stone0 = least ? float(0.95) : grey(texture(TEX.ground, q.mul(0.24)).depth(GROUND.rock).rgb).mul(2.6).add(0.42), stone = mix(mix(v(K.rock[0]), v(K.rock[1]), smoothstep(0.42, 0.58, who.r)), v(K.rock[2]), smoothstep(0.52, 0.66, who.b)).mul(stone0).mul(joint.mul(0.55).add(0.45)).mul(half.mul(0.3).oneMinus()).mul(crack.mul(0.40).oneMinus()).mul(fine.mul(0.30).add(0.82)).mul(f.mul(0.22).add(0.88));
  let c = mix(v(turf).mul(0.050).mul(grit.g.add(0.5)), soil.mul(0.80), at(0.09, jag, 0.05)); c = c.mul(roots.mul(0.9).add(1)).add(vec3(0.05, 0.035, 0.02).mul(roots)); c = mix(c, sand, bare); c = mix(c, clay, at(0.62, wave.r.sub(0.5).mul(0.55).add(jag), 0.07).mul(bare.oneMinus())); c = mix(c, gravel, at(1.30, wave.a.sub(0.5).mul(0.6).add(jag), 0.05)); c = mix(c, sand, at(1.72, swell.r.sub(0.5).mul(0.35).add(jag), 0.05)); c = mix(c, stone, at(2.75, wave.b.sub(0.5).mul(0.9).add(swell.a.sub(0.5).mul(0.24)).add(jag.mul(0.6)), 0.04));
  // Boulders in the clay, snow on the lip, and darkness further down.
  c = mix(c, vec3(0.30, 0.27, 0.22).mul(grit.g.add(0.55)), smoothstep(0.70, 0.74, n(q.mul(0.36)).b).mul(at(0.5, 0)).mul(at(2.6, 0).oneMinus()).mul(0.85)); c = mix(c, vec3(0.62, 0.68, 0.76), smoothstep(0.20, 0.05, attribute('aDeep', 'float').add(grit.r.sub(0.5).mul(0.16))).mul(smoothstep(0.1, 0.45, U.snow)));
  const low = attribute('aDeep', 'float').div(DEEP), dusk = smoothstep(1.0, 0.30, low).mul(low.mul(0.25).oneMinus()), done = shade(c).mul(dusk); m.colorNode = done; m.emissiveNode = done.mul(U.sky.dot(vec3(0.3, 0.59, 0.11))).mul(vec3(0.86, 0.78, 0.66)); /* light thrown back by nothing: warm, so that the shade is not blue */
  m.normalNode = transformNormalToView(normalWorldGeometry.add(vec3(grit.r.sub(0.5), grit.a.sub(0.5).mul(1.6), grit.r.sub(0.5)).mul(least ? 0 : 0.55))).normalize(); return m;
}
const step2 = (v) => smoothstep(0.5, 0.52, v);

/** Water behind glass: bright under its skin, darker further down, with light that moves in it; in winter there is ice on top. */
function waterMaterial(C, Q, air) {
  if (Q.plain) return plainly(C, new THREE.MeshLambertNodeMaterial(), tone('deep'), normalWorldGeometry, false);
  const { U, n, shade } = C, m = new THREE.MeshBasicNodeMaterial(), p = positionWorld, along = p.x.add(p.z), d = attribute('aDeep', 'float'), [near, far, clear] = kindOf(air), t = U.time, beam = n(vec2(along.mul(0.16).add(t.mul(0.011)).add(d.mul(0.05)), t.mul(0.006))).r;
  let c = mix(vec3(...near).mul(1.9), vec3(...far).mul(2.1), exp(d.mul(-1.7 / clear)).oneMinus()).mul(smoothstep(0.35, 0.7, beam).mul(exp(d.mul(-1.5))).mul(0.55).add(0.9)); c = mix(c, vec3(...near).mul(2.4).add(0.16), smoothstep(0.045, 0.012, d)); c = mix(c, mix(vec3(0.42, 0.55, 0.62), vec3(0.72, 0.80, 0.86), n(vec2(along.mul(0.3), d)).r), smoothstep(0.17, 0.13, d).mul(smoothstep(0.2, 0.6, U.ice)));
  c = c.mul(smoothstep(1.2, 5.0, d).mul(0.55).oneMinus()); m.colorNode = shade(c).mul(U.sky.mul(1.35).add(0.34)); return m;
}

/** H: the heights of the ground, D: into how many pieces its mesh divides a tile; both meet in the same points. turf: the colour of the grass. */
export function createStrata(group, { S, C, H, Q, D, ground, turf = [1, 1, 1] }) {
  const { N } = S, rows = ROWS[Q.least ? 'least' : Q.level] || ROWS.mid, R = rows.length, L = N * D + 1, air = S.air || '', all = L * 4, seed = (S.seed || 1) % 911, SIDES = [[0, N, 1, 0, 0, 1], [N, N, 0, -1, 1, 0], [N, 0, -1, 0, 0, -1], [0, 0, 0, 1, -1, 0]] /* where it begins (x, z), which way it runs, which way it looks; once round the land */;
  const pos = new THREE.BufferAttribute(new Float32Array(all * R * 3), 3), deep = new THREE.BufferAttribute(new Float32Array(all * R), 1), wp = new THREE.BufferAttribute(new Float32Array(all * 6), 3), wd = new THREE.BufferAttribute(new Float32Array(all * 2), 1), whole = new THREE.BufferGeometry(), index = [], panes = [];
  /** How far a bed stands out of the cut: hard ones more, soft ones less, all of them a little ragged. */
  const out = (a, y, d) => { if (!d) return 0; const w = noise(a * 0.9 + 3, y * 1.7, seed) - 0.5, bed = noise(7.7, Math.floor((y + a * 0.035) * 1.22) * 3.3, seed + 5), big = noise(a * 0.13, y * 0.4, seed + 9) - 0.5; return d < 0.35 ? -0.05 + w * 0.05 : d < 2.3 ? w * 0.12 + big * 0.10 : w * 0.16 + (bed - 0.5) * 0.34 + big * 0.24; };
  function shape() {
    let low = 0; for (const [sx, sz, tx, tz] of SIDES) for (let i = 0; i < L; i++) low = Math.min(low, H.at(sx + tx * i / D, sz + tz * i / D)); const base = Math.max(DEEP, 5.6 - low);
    SIDES.forEach(([sx, sz, tx, tz, nx, nz], s) => { const next = SIDES[(s + 1) % 4], last = SIDES[(s + 3) % 4]; for (let i = 0; i < L; i++) {
      const x = sx + tx * i / D, z = sz + tz * i / D, top = H.at(x, z), a = x + z, ox = nx + (i === 0 ? last[4] : i === L - 1 ? next[4] : 0), oz = nz + (i === 0 ? last[5] : i === L - 1 ? next[5] : 0), c = s * L + i;
      for (let r = 0; r < R; r++) { const d = rows[r], u = Math.min(1, Math.max(0, (d - 1) / 5)), y = top - d + (-base - (top - DEEP)) * u * u * (3 - 2 * u), o = out(a, y, d), k = c * R + r; pos.setXYZ(k, x + ox * o, y, z + oz * o); deep.setX(k, d); }
      const bed = Math.min(WATER, top); wp.setXYZ(c * 2, x, WATER, z); wp.setXYZ(c * 2 + 1, x, bed, z); wd.setX(c * 2, 0); wd.setX(c * 2 + 1, WATER - bed);
    } }); pos.needsUpdate = deep.needsUpdate = wp.needsUpdate = wd.needsUpdate = true; whole.computeVertexNormals(); for (const [mesh, from, to] of panes) { let wet = false; for (let c = from; c <= to && !wet; c++) wet = wd.getX(c * 2 + 1) > 0.005; mesh.visible = wet; }
  }
  whole.setAttribute('position', pos); whole.setAttribute('aDeep', deep); for (let s = 0; s < 4; s++) for (let i = 0; i < L - 1; i++) for (let r = 0; r < R - 1; r++) { const a = (s * L + i) * R + r, b = a + R; index.push(a, a + 1, b + 1, a, b + 1, b); } whole.setIndex(new THREE.BufferAttribute(new Uint32Array(index), 1));
  const earth = earthMaterial(C, Q, N, air, ground, turf), water = waterMaterial(C, Q, air), PART = 24 * D;
  for (let s = 0; s < 4; s++) for (let i = 0; i < L - 1; i += PART) {
    const to = Math.min(L - 1, i + PART), [sx, sz, tx, tz] = SIDES[s], mid = (i + to) / 2 / D, ball = new THREE.Sphere(new THREE.Vector3(sx + tx * mid, -2, sz + tz * mid), Math.hypot((to - i) / 2 / D, 11) + 1), g = new THREE.BufferGeometry(), w = new THREE.BufferGeometry(), wet = [];
    for (const k of ['position', 'normal', 'aDeep']) g.setAttribute(k, whole.attributes[k] || (whole.computeVertexNormals(), whole.attributes[k])); g.setIndex(new THREE.BufferAttribute(new Uint32Array(index.slice((s * (L - 1) + i) * (R - 1) * 6, (s * (L - 1) + to) * (R - 1) * 6)), 1)); g.boundingSphere = ball; const wall = new THREE.Mesh(g, earth); wall.name = 'strata'; group.add(wall);
    for (let c = s * L + i; c < s * L + to; c++) wet.push(c * 2, c * 2 + 1, c * 2 + 3, c * 2, c * 2 + 3, c * 2 + 2); w.setAttribute('position', wp); w.setAttribute('aDeep', wd); w.setIndex(new THREE.BufferAttribute(new Uint32Array(wet), 1)); w.boundingSphere = ball; const pane = new THREE.Mesh(w, water); pane.name = 'cut water'; panes.push([pane, s * L + i, s * L + to]); group.add(pane);
  }
  shape(); return { /** The ground at the border has changed. */ redo: shape };
}
