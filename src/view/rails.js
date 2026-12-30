// The railway as one sees it. The track is made of short pieces that the graphics card bends along a smooth way through the middles of the tiles;
// bridges stand on piers, both ends have a station, and the freight train follows the bends car by car. Reads the simulation, never writes to it.
import * as THREE from 'three/webgpu';
import { attribute, clamp, float, floor, max, mix, normalLocal, normalWorld, normalize, positionGeometry, positionLocal, positionWorld, smoothstep, step, transformNormalToView, varying, vec3 } from 'three/tsl';
import { PIECE } from '../blocks/rail.js';
import { TEAM } from '../blocks/teams.js';
import { order, whenReady, hold } from './mason.js';

/** Where the model of a train is cut into cars, from the head to the tail; which cars run one behind the other; and where it smokes: [x, height, how much]. */
const CARS = { 5: [[0.57, 9], [-0.01, 0.57], [-1.07, -0.01], [-9, -1.07]], 6: [[0.26, 9], [-0.81, 0.26], [-9, -0.81]], 7: [[1, 9], [0, 1], [-1, 0], [-9, -1]], 8: [[0.83, 9], [-0.83, 0.83], [-9, -0.83]] };
const ENDS = { 5: [2.27, -2.03], 6: [2.27, -1.91], 7: [2.37, -2.37], 8: [2.43, -2.43] }, RUNS = { 5: [0, 1, 2, 3, 2], 6: [0, 2, 1, 2], 7: [0, 2, 1, 2, 3], 8: [0, 1, 2] }, SMOKE = { 5: [2.0, 0.98, 1], 6: [1.05, 0.75, 0.35] };
const MAST = 5, PIER = 3, age = (a) => Math.max(5, Math.min(8, a || 5));

export function createRails({ scene, S, C, Q, land, fx, me = 0, seen }) {
  const N = S.N, { n, shade, snowed } = C, known = new Map() /* tile → { e, type, done, k, a } */, hue = (p) => TEAM[(S.players[p]?.hue ?? p ?? 0) % 16], late = (p) => age(S.players[p]?.charter);
  // ── what it is made of ──
  const paint = () => { const p = attribute('aPaint', 'vec4'), kind = floor(floor(p.a.mul(255).add(0.5)).div(32)), q = positionWorld, grain = Q.least ? float(1) : n(q.xz.mul(1.9).add(q.y.mul(0.7))).a.mul(0.55).add(0.72); return { c: p.rgb.pow(vec3(2.2)).mul(grain), light: varying(step(5.5, kind).mul(step(kind, 6.5))) }; };
  function finish(m, up, high) { const { c, light } = paint(), dark = smoothstep(-0.1, 0.16, high).mul(0.45).add(0.55), k = snowed(c.mul(dark), light.oneMinus(), 0.35, up); m.colorNode = shade(k); m.emissiveNode = shade(c.mul(light).mul(1.3)); m.roughnessNode = float(0.8); m.metalness = 0; m.side = THREE.DoubleSide; m.shadowSide = THREE.DoubleSide; return m; }
  /** Bends a piece from one point to the next: iA = the first point and how far it is built, iB = the second and what it is (0 track, 1 may be laid, 2 may not), iC = the ways it looks at both. */
  function bent(ghost) {
    const m = new THREE.MeshStandardNodeMaterial(), A = attribute('iA', 'vec4'), B = attribute('iB', 'vec4'), D = attribute('iC', 'vec4'), p = positionGeometry, t = clamp(p.x.div(PIECE).add(0.5), -0.02, 1.02), far = B.xz.sub(A.xz).length(), t2 = t.mul(t), t3 = t2.mul(t);
    const at = A.xz.mul(t3.mul(2).sub(t2.mul(3)).add(1)).add(D.xy.mul(far).mul(t3.sub(t2.mul(2)).add(t))).add(B.xz.mul(t2.mul(3).sub(t3.mul(2)))).add(D.zw.mul(far).mul(t3.sub(t2))), way = normalize(mix(D.xy, D.zw, t)), y = mix(A.y, B.y, t).add(p.y.mul(max(A.w, step(p.y, 0))));
    m.positionNode = vec3(at.x.sub(way.y.mul(p.z)), y, at.y.add(way.x.mul(p.z))); const nr = normalLocal, bentN = varying(vec3(way.x.mul(nr.x).sub(way.y.mul(nr.z)), nr.y, way.y.mul(nr.x).add(way.x.mul(nr.z)))); m.normalNode = transformNormalToView(normalize(bentN));
    finish(m, bentN.y, varying(p.y)); if (ghost) { const bad = varying(step(1.5, B.w)); m.colorNode = mix(m.colorNode, mix(vec3(0.20, 0.72, 0.32), vec3(0.85, 0.16, 0.10), bad), 0.62); m.emissiveNode = mix(vec3(0.03, 0.16, 0.06), vec3(0.20, 0.02, 0.01), bad); m.transparent = true; m.opacity = 0.72; m.depthWrite = false; } return m;
  }
  const stuff = [bent(false), bent(true)], solid = finish(new THREE.MeshStandardNodeMaterial(), normalWorld.y, varying(positionLocal.y));
  const wish = (key, a, v, p) => { const e = order({ key, a, r: 'eu', p: 0, l: 'fm', v, team: hue(p ?? 0) }); return e; }, held = [], keep = (e) => { if (!held.includes(e)) held.push(hold(e)); return e; };

  // ── pieces of one kind, all in one go ──
  const heaps = new Map();
  function heap(key, a, v, ghost) {
    const name = `${key}|${a}|${v}|${ghost ? 1 : 0}`; let h = heaps.get(name); if (h) return h; h = { list: [], mesh: null, room: 0, ghost, e: keep(wish(key, a, v)) }; heaps.set(name, h); if (!h.e.ready) whenReady(h.e).then(() => { fresh = true; if (ghost) draft(last); }); return h;
  }
  function pour(h) {
    if (!h.e.ready || !h.e.solid) return; const n = h.list.length; if (!n) { if (h.mesh) h.mesh.visible = false; return; }
    if (!h.mesh || h.room < n) { h.room = Math.max(32, Math.ceil(n * 1.5)); const g = new THREE.InstancedBufferGeometry(), o = h.e.solid; g.setIndex(o.index); for (const k of ['position', 'normal', 'aPaint']) g.setAttribute(k, o.attributes[k]); for (const k of ['iA', 'iB', 'iC']) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(h.room * 4), 4).setUsage(THREE.DynamicDrawUsage)); if (h.mesh) scene.remove(h.mesh); h.mesh = new THREE.Mesh(g, stuff[h.ghost ? 1 : 0]); h.mesh.frustumCulled = false; h.mesh.castShadow = !h.ghost; h.mesh.receiveShadow = true; if (h.ghost) h.mesh.renderOrder = 3; scene.add(h.mesh); }
    const g = h.mesh.geometry, [A, B, D] = ['iA', 'iB', 'iC'].map((k) => g.attributes[k]); h.list.forEach((q, i) => { A.array.set(q[0], i * 4); B.array.set(q[1], i * 4); D.array.set(q[2], i * 4); }); A.needsUpdate = B.needsUpdate = D.needsUpdate = true; g.instanceCount = n; h.mesh.visible = true;
  }

  // ── a smooth way ──
  /** From tiles to points PIECE apart: { x, y, z, dx, dz, i = tile, s = how far along }. wet(tile) = whether a bridge is needed. open: which ends stop there. */
  function smooth(way, wet, open = [true, true]) {
    let p = way.map((i, k) => [i % N + 0.5, ((i / N) | 0) + 0.5, k]); if (p.length === 1) p = [[p[0][0] - 0.45, p[0][1], 0], [p[0][0] + 0.45, p[0][1], 0]]; else { const out = (a, b) => { const l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; return [a[0] + (a[0] - b[0]) / l * 0.42, a[1] + (a[1] - b[1]) / l * 0.42, a[2]]; }; if (open[0]) p.unshift(out(p[0], p[1])); if (open[1]) p.push(out(p.at(-1), p.at(-2))); }
    for (let r = 0; r < 3; r++) { const q = [p[0]]; for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1], m = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; if (i) q.push(m(0.25)); if (i < p.length - 2) q.push(m(0.75)); } q.push(p.at(-1)); p = q; }
    const at = [0]; for (let i = 1; i < p.length; i++) at.push(at[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const long = at.at(-1), m = Math.max(1, Math.round(long / PIECE)), out = []; let j = 1;
    for (let k = 0; k <= m; k++) { const s = long * k / m; while (j < p.length - 1 && at[j] < s) j++; const t = (s - at[j - 1]) / Math.max(1e-6, at[j] - at[j - 1]), a = p[j - 1], b = p[j], x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, i = way[Math.max(0, Math.min(way.length - 1, Math.round(a[2] + (b[2] - a[2]) * t)))]; out.push({ x, z, s, i, wet: wet(i), y: 0, dx: 1, dz: 0 }); }
    for (let k = 0; k <= m; k++) { const a = out[Math.max(0, k - 1)], b = out[Math.min(m, k + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; out[k].dx = (b.x - a.x) / l; out[k].dz = (b.z - a.z) / l; }
    // How high: on the ground, over water level from bank to bank, and never steeper from one piece to the next than it has to be.
    const ground = (q) => Math.max(land.heightAt(q.x, q.z), (land.heightAt(q.x - q.dz * 0.4, q.z + q.dx * 0.4) + land.heightAt(q.x + q.dz * 0.4, q.z - q.dx * 0.4)) / 2) + 0.02; for (const q of out) q.y = q.low = q.wet ? 0.34 : ground(q);
    for (let r = 0; r < 6; r++) for (let k = 1; k < m; k++) out[k].y = Math.max(out[k].low, out[k].y * 0.5 + (out[k - 1].y + out[k + 1].y) * 0.25); out.long = long; return out;
  }
  const along = (c, s) => { const n = c.length - 1, f = Math.min(1, Math.max(0, s / c.long)) * n, i = Math.min(n - 1, f | 0), t = f - i, a = c[i], b = c[i + 1]; return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t, dx: a.dx + (b.dx - a.dx) * t, dz: a.dz + (b.dz - a.dz) * t }; };
  /** Puts a way into the heaps. how(tile) = null (not drawn), or { a: age, k: how far it is built, say: 0–2 }. */
  function lay(c, how, ghost, bridge) {
    for (let k = 0; k < c.length - 1; k++) {
      const a = c[k], b = c[k + 1], h = how(a.i), over = bridge(a.i) || bridge(b.i); if (!h) continue; const q = [[a.x, a.y, a.z, h.k], [b.x, b.y, b.z, h.say], [a.dx, a.dz, b.dx, b.dz]]; heap(over ? 'railbridge' : 'rail', h.a, 5, ghost).list.push(q); if (ghost) continue;
      if (h.a === 7 && k % MAST === 2 && h.k > 0.99) heap('rail', 7, 6, false).list.push(q); if (over && k % PIER === 1) heap('railbridge', h.a, 4, false).list.push(q);
    }
  }

  // ── the ways there are ──
  let fresh = false, sign = '', ground = -1, stands = [], curves = new Map(), last = null;
  const DX = [1, 0, -1, 0, 1, -1, -1, 1], DY = [0, 1, 0, -1, 1, 1, -1, -1];
  /** Track that belongs to no line yet: from tile to tile, as straight as it goes. */
  function loose(taken) {
    const left = new Set([...known.keys()].filter((i) => !taken.has(i))), out = [], next = (i, k0, from) => { let best = -1, least = 9; const x = i % N, y = (i / N) | 0; for (let k = 0; k < 8; k++) { const j = i + DY[k] * N + DX[k]; if (x + DX[k] < 0 || x + DX[k] >= N || !from.has(j)) continue; if (k > 3 && (known.has(y * N + x + DX[k]) || known.has((y + DY[k]) * N + x))) continue; const turn = k0 < 0 ? (k > 3 ? 1 : 0) : Math.abs(DX[k] - DX[k0]) + Math.abs(DY[k] - DY[k0]); if (turn < least) { least = turn; best = k; } } return best; };
    while (left.size) { const i = left.values().next().value, way = [i]; left.delete(i); const ends = [true, true]; for (const back of [false, true]) { let at = i, k = -1; if (back && way.length > 1) { const a = way[0], b = way[1], x = a % N - b % N, y = ((a / N) | 0) - ((b / N) | 0); k = DX.findIndex((v, q) => v === x && DY[q] === y); } for (;;) { const q = next(at, k, left); if (q < 0) { const t = next(at, k, taken); if (t >= 0) { const j = at + DY[t] * N + DX[t]; back ? way.unshift(j) : way.push(j); ends[back ? 0 : 1] = false; } break; } k = q; at += DY[q] * N + DX[q]; left.delete(at); back ? way.unshift(at) : way.push(at); } } out.push([way, ends]); }
    return out;
  }
  /** A platform beside the track near its end, on a side where nothing stands. */
  function platform(c, end, a, id) {
    let best = null; for (let s = 1.9; s < Math.min(6, c.long / 2 - 1); s += 0.4) for (const side of [1, -1]) { const at = end ? c.long - s : s, m = along(c, at), p = along(c, at - 1.7), q = along(c, at + 1.7), bend = Math.abs(p.dx * q.dz - p.dz * q.dx), rise = Math.abs(p.y - q.y); let shut = 0; for (const u of [-1.5, -0.5, 0.5, 1.5]) for (const v of [0.75, 1.3]) { const x = Math.floor(m.x + m.dx * u + m.dz * side * v), y = Math.floor(m.z + m.dz * u - m.dx * side * v), i = y * N + x; if (x < 0 || y < 0 || x >= N || y >= N || S.at[i] || S.nodeK[i] || ![0, 1, 6].includes(S.terrain[i])) shut++; } if (shut) continue; const bad = bend * 3 + rise * 4 + s * 0.12; if (bend < 0.35 && rise < 0.5 && (!best || bad < best.bad)) best = { bad, m, side }; }
    if (!best) return; const e = keep(wish('rail', a, 3, id)), { m, side } = best, put = () => { if (!e.solid || !stands.includes(slot)) return; const o = slot.mesh = new THREE.Mesh(e.solid, solid); o.position.set(m.x, Math.max(m.y - 0.02, land.heightAt(m.x + m.dz * side, m.z - m.dx * side)), m.z); o.rotation.y = Math.atan2(-m.dz, m.dx) + (side < 0 ? Math.PI : 0); o.castShadow = o.receiveShadow = true; scene.add(o); }, slot = { mesh: null, x: m.x, y: m.z }; stands.push(slot); if (e.ready) put(); else whenReady(e).then(put);
  }
  function redraw() {
    fresh = false; for (const h of heaps.values()) if (!h.ghost) h.list.length = 0; for (const s of stands) if (s.mesh) scene.remove(s.mesh); stands = []; curves = new Map(); const wet = (i) => known.get(i)?.type === 'railbridge', how = (i) => { const q = known.get(i); return q ? { a: q.a, k: q.done ? 1 : 0.12 + q.k * 0.6, say: 0 } : null; }, taken = new Set();
    for (const l of S.lines || []) { const c = smooth(l.way, (i) => wet(i) || S.byId.get(S.at[i])?.type === 'railbridge'); curves.set(l.id, c); for (const i of l.way) taken.add(i); lay(c, how, false, wet); if (!l.cut) { const a = age(Math.max(S.players[l.p].charter, S.players[l.q].charter)); for (const end of [0, 1]) if (known.has(l.way.at(end ? -1 : 0))) platform(c, end, a, l.p); } }
    for (const [way, ends] of loose(taken)) lay(smooth(way, wet, ends), (i) => (taken.has(i) ? null : how(i)), false, wet); for (const h of heaps.values()) if (!h.ghost) pour(h);
  }

  // ── trains ──
  const trains = new Map(), parts = new Map();
  /** The cars of a train as separate shapes; each keeps its place in the whole model. */
  function cars(a, p) {
    const key = a + hue(p); let q = parts.get(key); if (q) return q.ready ? q : null; const e = keep(wish('rail', a, 2, p)); q = { ready: false, list: [] }; parts.set(key, q);
    whenReady(e).then(() => { const g = e.solid; if (!g) return; const P = g.attributes.position, I = g.index; q.list = CARS[a].map(([lo, hi]) => { const idx = []; for (let i = 0; i < I.count; i += 3) { const x = (P.getX(I.getX(i)) + P.getX(I.getX(i + 1)) + P.getX(I.getX(i + 2))) / 3; if (x >= lo && x < hi) idx.push(I.getX(i), I.getX(i + 1), I.getX(i + 2)); } const o = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'aPaint']) o.setAttribute(k, g.attributes[k]); o.setIndex(idx); const a0 = Math.max(lo, ENDS[a][1]), a1 = Math.min(hi, ENDS[a][0]); return { g: o, mid: (a0 + a1) / 2, long: a1 - a0 }; }); q.ready = true; }); return null;
  }
  const M = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), swap = new THREE.Matrix4(); let puffs = 0;
  function run(dt, alpha) {
    const live = new Set(); puffs += dt; const smoke = puffs > 0.06; if (smoke) puffs = 0;
    for (const l of S.lines || []) {
      const c = curves.get(l.id); if (!c || l.gone) continue; const a = age(Math.max(S.players[l.p].charter, S.players[l.q].charter)), q = cars(a, l.p); if (!q) continue; live.add(l.id); let t = trains.get(l.id); if (t && t.key !== q) { for (const m of t.cars) scene.remove(m); t = null; }
      if (!t) { t = { key: q, cars: RUNS[a].map((k) => { const m = new THREE.Mesh(q.list[k].g, solid); m.matrixAutoUpdate = false; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; scene.add(m); return m; }) }; trains.set(l.id, t); }
      const long = RUNS[a].reduce((s, k) => s + q.list[k].long, 0), way = l.at.at(-1) || 1, s = l.ps + (l.s - l.ps) * alpha, head = long + s / way * Math.max(0, c.long - long); t.at = along(c, head - long / 2); let from = head;
      RUNS[a].forEach((k, i) => {
        const car = q.list[k], m = t.cars[i], f = along(c, from - car.long * 0.12), b = along(c, from - car.long * 0.88); from -= car.long; const x = (f.x + b.x) / 2, z = (f.z + b.z) / 2; m.visible = seen(x, z); if (!m.visible) return; X.set(f.x - b.x, f.y - b.y, f.z - b.z).normalize(); Z.set(-X.z, 0, X.x).normalize(); Y.crossVectors(Z, X); m.matrix.makeBasis(X, Y, Z).setPosition(x, (f.y + b.y) / 2, z).multiply(swap.makeTranslation(-car.mid, 0, 0)); m.matrixWorldNeedsUpdate = true;
        if (!i && SMOKE[a] && smoke && Math.random() < (l.wait ? 0.22 : 0.95) * (0.4 + SMOKE[a][2] * 0.6)) { const [sx, sy, k2] = SMOKE[a], d = sx - car.mid, white = Math.random() < 0.4; fx.puff(x + X.x * d, (f.y + b.y) / 2 + sy + X.y * d, z + X.z * d, { vx: 0.10 + Math.random() * 0.12, vz: -0.05 + Math.random() * 0.1, vy: 0.55 + Math.random() * 0.3, life: 1.6 + Math.random() * 1.2, s0: 0.10, s1: 0.75 * (0.4 + k2 * 0.6), c: k2 < 1 ? [0.16, 0.15, 0.15] : white ? [0.88, 0.88, 0.88] : [0.42, 0.41, 0.41], thick: 0.62 * (0.4 + k2 * 0.6) }); }
      });
    }
    for (const [id, t] of trains) if (!live.has(id)) { for (const m of t.cars) scene.remove(m); trains.delete(id); }
  }

  // ── a way that is only planned ──
  /** way: tiles in order, spots: [[x, y, ok], …] of those still to be laid, wet(tile). */
  function draft(p) { last = p; for (const h of heaps.values()) if (h.ghost) h.list.length = 0; if (p?.way?.length) { const say = new Map(p.spots.map(([x, y, ok]) => [y * N + x, ok ? 1 : 2])), a = late(me); lay(smooth(p.way, p.wet), (i) => (say.has(i) ? { a, k: 1, say: say.get(i) } : null), true, p.wet); } for (const h of heaps.values()) if (h.ghost) pour(h); }

  return {
    draft, has: (e) => known.has(e.ty * N + e.tx), /** Where the train of a line is now, or nothing. */ trainOf: (id) => trains.get(id)?.at || null,
    /** A piece of track in sight, as it is now. */
    show(e) { const i = e.ty * N + e.tx, a = late(e.p), k = Math.floor((e.progress || 0) * 6) / 6; let q = known.get(i); if (q && q.e === e && q.done === !!e.done && q.k === k && q.a === a) return; if (!q) land.tread(e.tx, e.ty, 1, 0.55, 1); known.set(i, { e, type: e.type, done: !!e.done, k, a }); fresh = true; },
    /** Once a picture. */
    draw(dt, alpha) {
      for (const [i, q] of known) if (!S.byId.has(q.e.id) && (seen(q.e.x, q.e.y) || q.e.p === me)) { known.delete(i); fresh = true; }
      const now = (S.lines || []).map((l) => l.id + (l.cut ? '-' : '+') + l.way.length + '.' + l.way[1] + Math.max(S.players[l.p].charter, S.players[l.q].charter)).join(); if (now !== sign || land.turn !== ground) { sign = now; ground = land.turn; fresh = true; } if (fresh) redraw(); run(dt, alpha);
    },
    /** The land has been shaped anew. */
    resettle() { fresh = true; }, /** To an earlier moment: what lies there then shows itself again. */ forget() { known.clear(); fresh = true; },
    dispose() { for (const h of heaps.values()) if (h.mesh) scene.remove(h.mesh); heaps.clear(); },
  };
}
