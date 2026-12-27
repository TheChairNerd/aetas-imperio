// Explosions that really happened: gas, soot and dust worked out in a box of air (tools/art/boom.py) and photographed from the height of the game's camera.
// Every picture knows how the smoke is lit from five sides, how thick it is, how hot, and where it moves next, so the sun of the game lights it whichever way the camera turns.
import * as THREE from 'three/webgpu';
import { attribute, varying, uniform, uv, positionLocal, cameraPosition, vec2, vec3, float, mix, smoothstep, step, exp, pow, floor, max, texture, length, Fn } from 'three/tsl';
import { boomSheets } from './textures.js';

/** wide, high: tiles across the picture and how far its middle lies over the ground; the rest says when each picture was taken; open: even those see it who have never been there. */
const KIND = {
  shell: { wide: 4.2, high: 1.42, last: 2.6, bend: 1.8, first: 0.012, n: 32, rows: 4, far: 0.02405, at: 24, size: 2048 },
  nuke: { wide: 2.8, high: 0.86, last: 9.5, bend: 1.5, first: 0.03, n: 32, rows: 4, far: 0.04162, at: 3, size: 3072, open: true },
}, LIGHT = 0.55, HOT = 20;

export function createBlasts(scene, C, Q, { right, up, eye, sunward }) {
  const { U, n, shade, veil } = C, sets = {}, side = uniform(new THREE.Vector3()), v = new THREE.Vector3(); let pictures = 0;
  function set(name) {
    if (sets[name]) return sets[name]; const K = KIND[name], s = sets[name] = { ready: false, live: [] };
    s.wait = boomSheets(name, Q.fine ? K.size : K.size / 2).then(([A, B, M]) => {
      const g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, 1, 2, 14), a = s.a = {}; g.index = p.index; for (const k of ['position', 'uv', 'normal']) g.setAttribute(k, p.attributes[k]); for (const k of ['iAt', 'iLook', 'iTint']) { a[k] = new THREE.InstancedBufferAttribute(new Float32Array(K.at * 4), 4); a[k].setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a[k]); } a.iAt.array.fill(-999); g.instanceCount = K.at;
      const at = attribute('iAt', 'vec4'), look = attribute('iLook', 'vec4'), t = U.time.sub(at.w).mul(look.z), on = step(0, t).mul(step(t, K.last)), big = look.x.mul(on), now = varying(t), flip = varying(look.y), tint = varying(attribute('iTint', 'vec4'));
      const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation });
      m.positionNode = Fn(() => { // it stands facing the eye, a little in front of its own middle; what would hang below the ground lies on it
        const w = big.mul(K.wide), q = at.xyz.add(vec3(0, big.mul(K.high), 0)).add(right.mul(positionLocal.x.mul(w))).add(up.mul(positionLocal.y.mul(w))), low = at.y.add(0.12).sub(q.y).div(cameraPosition.y.sub(q.y).max(0.5)), near = big.mul(0.34).div(length(cameraPosition.sub(q)).max(1)); return mix(q, cameraPosition, max(low, near).clamp(0, 0.9)); })();
      const k = pow(now.sub(K.first).div(K.last).clamp(0, 1), 1 / K.bend).mul(K.n - 1).min(K.n - 1.001), k0 = floor(k), f = k.sub(k0), x = mix(uv().x, uv().x.oneMinus(), step(flip, 0)), y = uv().y.oneMinus(), wob = n(vec2(x.mul(1.9).add(tint.w), y.mul(1.9).sub(now.mul(0.012)))).xy.sub(0.5), here = vec2(x, y).add(wob.mul(0.012));
      const cell = (q, i) => vec2(q.x.clamp(0.004, 0.996).add(i.mod(8)).div(8), q.y.clamp(0.004, 0.996).add(floor(i.div(8))).div(K.rows)), go = texture(M, cell(here, k0)).xy.sub(0.5).mul(2 * K.far), p0 = here.sub(go.mul(f)), p1 = here.add(go.mul(f.oneMinus())), i1 = k0.add(1);
      const a0 = mix(texture(A, cell(p0, k0)), texture(A, cell(p1, i1)), f), b0 = mix(texture(B, cell(p0, k0)), texture(B, cell(p1, i1)), f), thick = a0.a, turned = side.x.mul(flip);
      // the sun comes partly from a side, partly from above, partly from in front or behind; the sky from everywhere, most of all from above
      const sun = mix(a0.g, a0.r, step(0, turned)).mul(turned.mul(turned)).add(a0.b.mul(side.y.mul(side.y))).add(mix(b0.b, b0.r, step(0, side.z)).mul(side.z.mul(side.z))), sky = a0.b.mul(0.45).add(a0.r.add(a0.g).add(b0.r).mul(0.18));
      const heat = b0.g.mul(b0.g).mul(HOT).mul(varying(look.w)), h = heat.div(heat.mul(0.085).add(1)), glow = vec3(h.mul(0.95), pow(h, 1.42).mul(0.205), pow(h, 2.15).mul(0.0165)), drift = now.mul(0.02), grain = n(vec2(x.mul(4.3).add(tint.w), y.mul(4.3).add(drift))).a.sub(0.5).mul(0.42).add(n(vec2(x.mul(11).sub(drift), y.mul(11).add(tint.w))).r.sub(0.5).mul(0.30)).add(1);
      const lit = tint.xyz.mul(U.sun.mul(pow(sun, 1.75)).mul(6.6).add(U.sky.mul(sky).mul(1.6))).mul(LIGHT).mul(grain).div(heat.mul(0.9).add(1)), seen = K.open ? float(1) : smoothstep(0.45, 0.95, veil()); m.colorNode = (K.open ? lit : shade(lit.div(thick.max(0.02))).mul(thick)).add(glow.mul(seen)); m.opacityNode = thick;
      const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 6; scene.add(mesh);
      // and what it does to the ground: light while it burns, shade while the smoke stands
      const u = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation }), W = K.wide * 1.7;
      u.positionNode = at.xyz.add(vec3(positionLocal.x, 0, positionLocal.y.negate()).mul(big.mul(W))).add(vec3(0, 0.10, 0)); const q = uv().sub(0.5), d = length(q).mul(2), gone = length(q.sub(vec2(0.55, 0.36).mul(0.17))).mul(2), part = now.div(K.last), shine = exp(part.mul(-11)).mul(smoothstep(1, 0, d).pow(2.2)), dark = smoothstep(0.60, 0.10, gone).mul(smoothstep(0, 0.10, part)).mul(smoothstep(1, 0.55, part)).mul(0.42);
      const front = pow(part.div(0.13).clamp(0, 1), 0.7).mul(0.86), wave = K.open ? smoothstep(0.075, 0, d.sub(front).abs()).mul(smoothstep(0.13, 0.05, part)).mul(smoothstep(0, 0.006, part)).mul(0.34) : float(0); u.colorNode = vec3(2.6, 0.95, 0.22).mul(shine).add(vec3(1, 0.93, 0.82).mul(wave)).mul(seen); u.opacityNode = dark.mul(seen); u.side = THREE.DoubleSide; const floorMesh = new THREE.Mesh(g, u); floorMesh.frustumCulled = false; floorMesh.renderOrder = 4; scene.add(floorMesh); s.ready = true;
    }).catch((e) => { console.warn('No explosions:', e); }); return s;
  }
  /** It bursts at x, y, z; size: how many tiles one unit of the simulation measures. Says whether it could be shown. */
  function boom(name, x, y, z, size = 1, { tint = [1, 0.93, 0.86], speed = 1, heat = 1, born = U.time.value } = {}) {
    const s = set(name), K = KIND[name]; if (!s.ready) return false; const now = U.time.value, deep = (o) => Math.round(eye.value.x * o.x + eye.value.y * o.y + eye.value.z * o.z);
    s.live = s.live.filter((o) => (now - o.born) * o.speed < K.last && o.born < now + 9).slice(1 - K.at); s.live.push({ x, y, z, born, size, speed, heat, tint, flip: Math.random() < 0.5 ? -1 : 1, seed: Math.random() });
    const list = [...s.live].sort((p, q) => deep(p) - deep(q) || p.born - q.born), { iAt, iLook, iTint } = s.a; for (let i = 0; i < K.at; i++) { const o = list[i]; if (!o) { iAt.setXYZW(i, 0, 0, 0, -999); iLook.setXYZW(i, 0, 1, 1, 0); continue; } iAt.setXYZW(i, o.x, o.y, o.z, o.born); iLook.setXYZW(i, o.size, o.flip, o.speed, o.heat); iTint.setXYZW(i, ...o.tint, o.seed); } // the farthest first, and new fire over old smoke
    iAt.needsUpdate = iLook.needsUpdate = iTint.needsUpdate = true; return true;
  }
  return { boom, /** Fetches the pictures before they are needed. */ fetch: (name) => set(name).wait, update() { if (++pictures === 120) set('shell'); side.value.set(sunward.dot(v.copy(right.value)), sunward.dot(v.copy(up.value)), sunward.dot(v.copy(eye.value))); } };
}
