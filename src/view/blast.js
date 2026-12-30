// Explosions that really happened: gas, soot and dust worked out in a box of air (tools/art/boom.py) and photographed from the height of the game's camera.
// Every picture knows how the smoke is lit from five sides, how thick it is, how hot, and where it moves next, so the sun of the game lights it whichever way the camera turns.
// It also knows how near to the eye the smoke begins and how far back it goes. So a cloud is not one flat picture but two or three curved skins, one behind the other: a tree or a wall
// stands in the middle of it, half swallowed, and when the camera goes round, the near billows pass before the far ones.
import * as THREE from 'three/webgpu';
import { attribute, varying, uniform, uv, positionLocal, cameraPosition, vec2, vec3, float, mix, smoothstep, step, exp, pow, floor, fract, max, dot, cos, sin, texture, length, Fn, cameraViewMatrix, cameraNear, cameraFar, vec4, viewZToPerspectiveDepth } from 'three/tsl';
import { boomSheets } from './textures.js';

/** wide, high: tiles across the picture and how far its middle lies over the ground; the rest says when each picture was taken; open: even those see it who have never been there;
 * deep: how deep the box is, measured in its width (only those that stand in the land with depth);
 * aim: it is shot out in a direction, from this far left of the middle and this high over the ground; loop: it burns on and on; shine, dark: light and shade on the ground. */
const KIND = {
  shell: { wide: 4.2, high: 1.42, last: 2.6, bend: 1.8, first: 0.012, n: 32, rows: 4, far: 0.02405, at: 24, size: 2048, deep: 1.25 },
  vapour: { wide: 4.8, high: 1.04, last: 4.6, bend: 1.75, first: 0.012, n: 32, rows: 4, far: 0.03563, at: 10, size: 2560, deep: 5.6 / 4.8, dark: 0.5 },
  nuke: { wide: 2.8, high: 0.86, last: 9.5, bend: 1.5, first: 0.03, n: 32, rows: 4, far: 0.04162, at: 8, size: 3072, open: true, deep: 1.25 },
  crash: { wide: 4.1, high: 0.56, last: 6, bend: 1.35, first: 0.05, n: 32, rows: 4, far: 0.02798, at: 20, size: 2560, deep: 1.25, shine: 0, dark: 0.30 },
  musket: { wide: 2.44, high: 0.50, last: 2.4, bend: 2, first: 0.012, n: 32, rows: 4, far: 0.06314, at: 56, size: 1536, aim: [0.62, 0.55], shine: 0.35, dark: 0.12 },
  blaze: { wide: 2.9, high: 1.18, last: 32 / 15, n: 32, rows: 4, far: 0.02282, size: 2048, loop: true },
}, LIGHT = 0.55, HOT = 20;

/** Several sheets over one another, the farthest first; skin: 0 = where the cloud ends, 1 = where it begins. */
function skins(N, w = 16) {
  const p = new THREE.PlaneGeometry(1, 1, w, w), n = p.attributes.position.count, g = new THREE.BufferGeometry(), many = (a, size) => { const o = new Float32Array(a.length * N); for (let i = 0; i < N; i++) o.set(a, a.length * i); return new THREE.BufferAttribute(o, size); };
  for (const [k, s] of [['position', 3], ['uv', 2], ['normal', 3]]) g.setAttribute(k, many(p.attributes[k].array, s)); g.setAttribute('skin', new THREE.BufferAttribute(Float32Array.from({ length: n * N }, (_, i) => Math.floor(i / n) / Math.max(1, N - 1)), 1));
  const index = []; for (let i = 0; i < N; i++) for (const q of p.index.array) index.push(q + n * i); g.setIndex(index); return g;
}

export function createBlasts(scene, C, Q, { right, up, eye, sunward }) {
  const { U, n, shade, veil } = C, sets = {}, LAYERS = Q.level === 'high' ? 3 : Q.level === 'mid' ? 2 : 1, side = uniform(new THREE.Vector3()), v = new THREE.Vector3(), SUN = vec3(sunward.x, sunward.y, sunward.z); let pictures = 0;
  /** Between two pictures: everything goes on from the first the way it moved, and comes back from the second. */
  function between(K, [A, B, M], here, k0, i1, f) {
    const cell = (q, i) => vec2(q.x.clamp(0.004, 0.996).add(i.mod(8)).div(8), q.y.clamp(0.004, 0.996).add(floor(i.div(8))).div(K.rows)), go = texture(M, cell(here, k0)).xy.sub(0.5).mul(2 * K.far), p0 = here.sub(go.mul(f)), p1 = here.add(go.mul(f.oneMinus()));
    return [mix(texture(A, cell(p0, k0)), texture(A, cell(p1, i1)), f), mix(texture(B, cell(p0, k0)), texture(B, cell(p1, i1)), f)];
  }
  /** The sun comes partly from a side, partly from above, partly from in front or behind; the sky from everywhere, most of all from above. */
  const light = (a, b, lamp) => { const sun = mix(a.g, a.r, step(0, lamp.x)).mul(lamp.x.mul(lamp.x)).add(a.b.mul(lamp.y.mul(lamp.y))).add(mix(b.b, b.r, step(0, lamp.z)).mul(lamp.z.mul(lamp.z))), sky = a.b.mul(0.45).add(a.r.add(a.g).add(b.r).mul(0.18)); return U.sun.mul(pow(sun, 1.75)).mul(6.6).add(U.sky.mul(sky).mul(1.6)).mul(LIGHT); };
  const glowing = (heat) => { const h = heat.div(heat.mul(0.085).add(1)); return vec3(h.mul(0.95), pow(h, 1.42).mul(0.205), pow(h, 2.15).mul(0.0165)); };
  const over = () => new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation });
  function set(name) {
    if (sets[name]) return sets[name]; const K = KIND[name], s = sets[name] = { ready: false, live: [] }, deep = LAYERS > 1 && !!K.deep, N = deep ? LAYERS : 1;
    s.wait = boomSheets(name, Q.fine ? K.size : K.size / 2, deep).then((T) => {
      const g = new THREE.InstancedBufferGeometry(), p = deep ? skins(N) : new THREE.PlaneGeometry(1, 1, 2, 14), a = s.a = {}; g.index = p.index; for (const k in p.attributes) g.setAttribute(k, p.attributes[k]); for (const k of ['iAt', 'iLook', 'iTint', 'iFace']) { a[k] = new THREE.InstancedBufferAttribute(new Float32Array(K.at * 4), 4); a[k].setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a[k]); } a.iAt.array.fill(-999); g.instanceCount = K.at;
      const at = attribute('iAt', 'vec4'), look = attribute('iLook', 'vec4'), t = U.time.sub(at.w).mul(look.z), on = step(0, t).mul(step(t, K.last)), big = look.x.mul(on), now = varying(t), tint = varying(attribute('iTint', 'vec4')), m = over(), aim = K.aim, lift = big.mul(aim ? aim[1] : 0);
      // which way the picture lies: upright, sometimes mirrored; or along the shot, with its upper side up
      const way = vec3(sin(look.y), 0, cos(look.y)), sx = dot(way, right), sy = dot(way, up), long = length(vec2(sx, sy)).max(0.05), hand = step(0, sx).mul(2).sub(1), ex = aim ? right.mul(sx).add(up.mul(sy)).div(long) : right.mul(look.y), ey = aim ? up.mul(sx).sub(right.mul(sy)).mul(hand).div(long) : up, lamp = varying(vec3(dot(ex, SUN), dot(ey, SUN), side.z));
      // where between two pictures it is; and how far before (or behind) its middle this skin lies, in tiles
      const pace = (t) => pow(t.sub(K.first).div(K.last).clamp(0, 1), 1 / K.bend).mul(K.n - 1).min(K.n - 1.001), before = (here, k0, f) => { const cell = (i) => vec2(here.x.clamp(0.01, 0.99).add(i.mod(8)).div(8), here.y.clamp(0.01, 0.99).add(floor(i.div(8))).div(K.rows)), d = mix(texture(T[3], cell(k0)), texture(T[3], cell(k0.add(1).min(K.n - 1))), f); return mix(d.g, d.r, attribute('skin', 'float')).sub(0.5).mul(K.wide * K.deep); };
      let zed = null, sill = null; if (deep) { const k = pace(t), k0 = floor(k), here = vec2(uv().x, uv().y.oneMinus()), off = varying(before(here, k0, k.sub(k0)).mul(big)), face = attribute('iFace', 'vec4'), turned = dot(vec3(face.x, 0, face.y), right).clamp(-0.18, 0.18);
        const w = big.mul(K.wide), mid = at.xyz.add(vec3(0, big.mul(K.high), 0)).add(ex.mul(positionLocal.x.mul(w))).add(ey.mul(positionLocal.y.mul(w))).add(right.mul(turned.mul(off))), low = at.y.add(0.10).sub(mid.y).div(cameraPosition.y.sub(mid.y).max(0.5)).clamp(0, 0.9), vz = cameraViewMatrix.mul(vec4(mid, 1)).z; zed = varying(vz).add(off); sill = varying(vz.mul(low.oneMinus())); s.shift = right.mul(turned.mul(off)); }
      m.positionNode = Fn(() => { // it stands facing the eye, a little in front of its own middle; what would hang below the ground lies on it
        const w = big.mul(K.wide), q = at.xyz.add(aim ? ex.mul(big.mul(aim[0]).mul(long)) : vec3(0, big.mul(K.high), 0)).add(ex.mul(positionLocal.x.mul(w).mul(aim ? long : 1))).add(ey.mul(positionLocal.y.mul(w))).add(deep ? s.shift : vec3(0)), low = at.y.sub(lift).add(0.12).sub(q.y).div(cameraPosition.y.sub(q.y).max(0.5)), near = big.mul(aim ? 0.16 : 0.34).div(length(cameraPosition.sub(q)).max(1)); return mix(q, cameraPosition, max(low, near).clamp(0, 0.9)); })();
      const k = pace(now), k0 = floor(k), f = k.sub(k0), x = uv().x, y = uv().y.oneMinus(), wob = n(vec2(x.mul(1.9).add(tint.w), y.mul(1.9).sub(now.mul(0.012)))).xy.sub(0.5), [a0, b0] = between(K, T, vec2(x, y).add(wob.mul(0.012)), k0, k0.add(1), f), thick = a0.a;
      const heat = b0.g.mul(b0.g).mul(HOT).mul(varying(look.w)), drift = now.mul(0.02), grain = n(vec2(x.mul(4.3).add(tint.w), y.mul(4.3).add(drift))).a.sub(0.5).mul(0.42).add(n(vec2(x.mul(11).sub(drift), y.mul(11).add(tint.w))).r.sub(0.5).mul(0.30)).add(1);
      const lit = tint.xyz.mul(light(a0, b0, lamp)).mul(grain).div(heat.mul(0.9).add(1)), seen = K.open ? float(1) : smoothstep(0.45, 0.95, veil()); const share = N > 1 ? thick.min(0.999).oneMinus().pow(1 / N).oneMinus().div(thick.min(0.999).max(0.004)).max(1 / N) : float(1); // the skins together are as thick and as bright as the cloud
      m.colorNode = (K.open ? lit : shade(lit.div(thick.max(0.02))).mul(thick)).add(glowing(heat).mul(seen)).mul(share); m.opacityNode = thick.mul(share); if (deep) m.depthNode = viewZToPerspectiveDepth(max(zed.add(grain.sub(1).mul(0.5)), sill).min(-0.2), cameraNear, cameraFar).clamp(0, 1); m.side = THREE.DoubleSide; m.forceSinglePass = true; // a mirrored picture shows its back
      const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 6; scene.add(mesh);
      // and what it does to the ground: light while it burns, shade while the smoke stands
      const u = over(), W = K.wide * 1.7; u.depthTest = false;
      u.positionNode = at.xyz.add(vec3(positionLocal.x, 0, positionLocal.y.negate()).mul(big.mul(W))).add(vec3(0, float(0.10).sub(lift), 0)); const q = uv().sub(0.5), d = length(q).mul(2), gone = length(q.sub(vec2(0.55, 0.36).mul(0.17))).mul(2), part = now.div(K.last), shine = exp(part.mul(-11)).mul(smoothstep(1, 0, d).pow(2.2)).mul(K.shine ?? 1), dark = smoothstep(0.60, 0.10, gone).mul(smoothstep(0, 0.10, part)).mul(smoothstep(1, 0.55, part)).mul(K.dark ?? 0.42);
      const front = pow(part.div(0.13).clamp(0, 1), 0.7).mul(0.86), wave = K.open ? smoothstep(0.075, 0, d.sub(front).abs()).mul(smoothstep(0.13, 0.05, part)).mul(smoothstep(0, 0.006, part)).mul(0.34) : float(0); u.colorNode = vec3(2.6, 0.95, 0.22).mul(shine).add(vec3(1, 0.93, 0.82).mul(wave)).mul(seen); u.opacityNode = dark.mul(seen); u.side = THREE.DoubleSide; const floorMesh = new THREE.Mesh(g, u); floorMesh.frustumCulled = false; floorMesh.renderOrder = 4; scene.add(floorMesh); s.ready = true;
    }).catch((e) => { console.warn('No explosions:', e); }); return s;
  }
  /** It bursts at x, y, z; size: how many tiles one unit of the simulation measures; way: the direction of a shot, as an angle. Says whether it could be shown. */
  function boom(name, x, y, z, size = 1, { tint = [1, 0.93, 0.86], speed = 1, heat = 1, born = U.time.value, way = null } = {}) {
    const s = set(name), K = KIND[name]; if (!s.ready) return false; const now = U.time.value, deep = (o) => Math.round(eye.value.x * o.x + eye.value.y * o.y + eye.value.z * o.z);
    s.live = s.live.filter((o) => (now - o.born) * o.speed < K.last && o.born < now + 9).slice(1 - K.at); s.live.push({ x, y, z, born, size, speed, heat, tint, flip: way ?? (Math.random() < 0.5 ? -1 : 1), seed: Math.random(), fx: eye.value.x, fz: eye.value.z });
    const list = [...s.live].sort((p, q) => deep(p) - deep(q) || p.born - q.born), { iAt, iLook, iTint, iFace } = s.a; for (let i = 0; i < K.at; i++) { const o = list[i]; if (!o) { iAt.setXYZW(i, 0, 0, 0, -999); iLook.setXYZW(i, 0, 1, 1, 0); continue; } iAt.setXYZW(i, o.x, o.y, o.z, o.born); iLook.setXYZW(i, o.size, o.flip, o.speed, o.heat); iTint.setXYZW(i, ...o.tint, o.seed); iFace.setXYZW(i, o.fx, o.fz, 0, 0); } // the farthest first, and new fire over old smoke
    iAt.needsUpdate = iLook.needsUpdate = iTint.needsUpdate = iFace.needsUpdate = true; return true;
  }
  /** Fire that burns on and on wherever `g` says (iAt: x, y, z, size). Small ones give no smoke. Tells when it is there. */
  function fire(g) {
    const K = KIND.blaze; return boomSheets('blaze', Q.fine ? K.size : K.size / 2).then((T) => {
      const at = attribute('iAt', 'vec4'), m = over(), big = at.w.mul(1.5), own = fract(at.x.mul(0.37).add(at.z.mul(0.71)).add(at.y.mul(0.53))), seed = varying(own), hand = step(0.5, fract(own.mul(7.3))).mul(2).sub(1), wide = 0.62, tall = 0.86, base = 0.07;
      const w = big.mul(K.wide), q = at.xyz.add(vec3(0, big.mul(K.high), 0)).add(right.mul(positionLocal.x.mul(wide).mul(w).mul(hand))).add(up.mul(positionLocal.y.add(0.5).mul(tall).add(base - 0.5).mul(w))); m.positionNode = mix(q, cameraPosition, big.mul(0.42).div(length(cameraPosition.sub(q)).max(1)).clamp(0, 0.9));
      const x = uv().x.sub(0.5).mul(wide).add(0.5), y = uv().y.mul(tall).add(base).oneMinus(), k = fract(U.time.div(K.last).mul(fract(seed.mul(3.7)).mul(0.3).add(0.85)).add(seed.mul(13))).mul(K.n), k0 = floor(k).min(K.n - 1), [a, b] = between(K, T, vec2(x, y), k0, k0.add(1).mod(K.n), k.sub(k0)), rim = smoothstep(0, 0.12, uv().x).mul(smoothstep(1, 0.88, uv().x)).mul(smoothstep(1, 0.80, uv().y));
      const heat = b.g.mul(b.g).mul(HOT), thick = a.a.mul(rim).mul(varying(smoothstep(0.26, 0.50, at.w))), lamp = varying(vec3(side.x.mul(hand), side.y, side.z)); m.colorNode = shade(light(a, b, lamp).div(a.a.max(0.02))).mul(thick).add(glowing(heat).mul(rim).mul(smoothstep(0.45, 0.95, veil()))); m.opacityNode = thick; m.side = THREE.DoubleSide;
      const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 6; scene.add(mesh); return true;
    }).catch((e) => { console.warn('No fires:', e); return false; });
  }
  const SOON = { 120: 'shell', 200: 'crash', 280: 'musket' };
  return { boom, fire, has: (name) => !!sets[name]?.ready, /** Fetches the pictures before they are needed. */ fetch: (name) => set(name).wait, update() { if (SOON[++pictures]) set(SOON[pictures]); side.value.set(sunward.dot(v.copy(right.value)), sunward.dot(v.copy(up.value)), sunward.dot(v.copy(eye.value))); } };
}
