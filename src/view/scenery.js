// What lies about in the land and has no part in the rules: old trunks, stones, bones, ruins, wrecks on the shore, lamps beside later streets,
// birds overhead and butterflies over the flowers. Its place comes from the land alone, so every player sees the same. Whoever builds clears it away.
import * as THREE from 'three/webgpu';
import { attribute, positionLocal, instanceIndex, vec3, float, sin, abs, fract } from 'three/tsl';
import { T, abyss, K } from '../sim/map.js';
import { PROPS, isProp, sceneryAge, streetThings } from '../blocks/props.js';
import { order, whenReady } from './mason.js';
import { STONES, GREENS, isNature } from '../sim/nature.js';
import { createNature } from './nature.js';

const CELL = 7, any = (a, b = 0) => { const v = Math.sin(a * 12.9898 + b * 78.233 + 4.7) * 43758.5453; return v - Math.floor(v); };
/** By the lie of the land, then by climate ('' = mild). The same name twice makes it twice as likely. */
const WOODS = { '': 'log log stump stump mushrooms mushrooms boulders dead', south: 'log stump boulders pots', desert: 'dead bones boulders', steppe: 'log boulders dead bones', jungle: 'log log carved mushrooms boulders stump', tropic: 'log log carved boulders stump', marsh: 'log dead dead mushrooms stump', north: 'log stump boulders dead mushrooms' },
  OPEN = { '': 'flowers flowers flowers boulders boulders milestone signpost shrine oldcart battle camp cairn bones hay', south: 'flowers flowers boulders pots signpost oldcart battle milestone shrine', desert: 'bones bones boulders boulders pots camp oldcart battle', steppe: 'flowers flowers bones cairn boulders boulders camp battle oldcart', jungle: 'flowers flowers termites boulders carved bones camp', tropic: 'flowers flowers flowers boulders carved camp pots', marsh: 'flowers dead boulders signpost bones cairn', north: 'boulders boulders cairn cairn sledge battle bones camp milestone' },
  GREAT = { '': 'ruin menhirs ruin', south: 'columns columns ruin', desert: 'columns ruin columns', steppe: 'menhirs menhirs', jungle: 'carved carved ruin', tropic: 'carved carved ruin', marsh: 'menhirs ruin', north: 'menhirs menhirs' }, SHORE = 'boat drift drift wreckage posts boat boulders', BOG = 'posts dead posts dead boat', CRAG = 'boulders boulders cairn bones';
const SAND = new Set(['ruin', 'columns', 'cairn', 'stump', 'log', 'mushrooms', 'flowers', 'boulders']);

export function createScenery({ scene, S, C, Q, land, blocks, me = 0, off = false }) {
  const { N } = S, things = new Map(), rich = Q.plain ? 0 : Q.flat ? 0.08 : Q.least ? 0.2 : Q.level === 'low' ? 0.45 : 1, dry = S.air === 'desert' || S.air === 'south'; let held = '', last = -1, gone = false, asked = null;
  const wet = (t) => t === T.RIVER || abyss(t) || t === T.FORD || t === T.REEDS, at = (a, x, y) => (x >= 0 && y >= 0 && x < N && y < N ? a[y * N + x] : -1);

  /** From very far up nobody sees a milestone, but each one is a piece of its own to draw, and once more for its shadow: on the widest lands there are two thousand. So
   *  the small ones go when a hundred tiles are in the picture, the ruins and the plain stones when it is more than twice that. */
  const small = new THREE.Group(), great = new THREE.Group(), GRAND = new Set(['ruin', 'columns', 'menhirs', 'carved']); small.name = 'litter small'; great.name = 'litter great'; scene.add(small, great);
  const near = (span) => { small.visible = span < (small.visible ? 105 : 95); great.visible = span < (great.visible ? 240 : 225); nature.far(span > 155); };

  // ── one thing ──
  const nature = createNature({ scene, S, C, Q, land });
  /** Where boulders are asked for, one of the carved stones lies: which one, its place says. The lightest pictures keep the simple ones. */
  const stone = (x, y) => 'n.' + ['round', 'hewn', 'slab', 'heap', 'hewn', 'shelf', 'round'][Math.floor(any(x * 3.1, y) * 7)];
  /** Sets it down and remembers it under a name; the model may come later. */
  function put(id, name, x, y, { v = 0, a = 3, l = 'fm', turn = any(x, y) * 6.283, size = 1.08 + any(y, x) * 0.4, fixed = false } = {}) {
    if (things.has(id)) return; if (name === 'boulders' && !Q.least) { name = wetAt(x, y) || at(S.terrain, x | 0, y | 0) === T.SAND ? 'n.river' : stone(x, y); size *= 0.66; }
    if (isNature(name)) { const n = name.slice(2); things.set(id, { id, name, x, y, room: (STONES[n]?.room || (GREENS[n] ? 0.35 : 0.3)) * size, mesh: null, fixed, nature: true, again() { nature.again(id); } }); nature.put(id, n, x, y, turn, size); return; }
    const key = 'x.' + name, q = { key, a, r: dry ? 'me' : S.air === 'jungle' || S.air === 'tropic' ? 'am' : 'eu', p: 0, l, v }, t = { id, name, x, y, room: (PROPS[name]?.[0] || 0.3) * size, mesh: null, fixed }; things.set(id, t); const e = order(q);
    whenReady(e).then(() => { if (gone || things.get(id) !== t || e.wrong) return; const g = t.mesh = blocks.stand(e, q); t.lie(g, turn, size); (GRAND.has(name) ? great : small).add(g); });
    t.lie = (g, w, s) => { g.position.set(x, Math.max(land.heightAt(x, y), wetAt(x, y) ? -0.2 : -9) - 0.015, y); g.rotation.y = w; g.scale.setScalar(s); g.updateMatrixWorld(true); g.traverse((m) => { m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; }); }; t.again = () => { if (t.mesh) t.lie(t.mesh, turn, size); };
  }
  const wetAt = (x, y) => wet(at(S.terrain, x | 0, y | 0)), away = (id) => { const t = things.get(id); if (!t) return; things.delete(id); if (t.nature) nature.away(id); if (t.mesh) blocks.drop(t.mesh); };

  // ── what the land has by itself ──
  function wild() {
    const out = new Map(); if (S.flat || off) return out; const mid = S.rule?.hold ? N / 2 : -99, kept = S.rule?.own ? S.rule.spots.flat() : []; /* the places of a game type stay free */
    for (let cy = 0; cy * CELL < N; cy++) for (let cx = 0; cx * CELL < N; cx++) {
      const c = cy * 97 + cx, luck = any(c, S.seed % 991); if (luck > 0.84 * rich) continue;
      for (let n = 0; n < 7; n++) {
        const x = cx * CELL + Math.floor(any(c, n * 3 + 1) * CELL), y = cy * CELL + Math.floor(any(c, n * 3 + 2) * CELL), k = y * N + x, g = at(S.terrain, x, y); if (x < 2 || y < 2 || x > N - 3 || y > N - 3 || S.nodeK[k] || (g > T.MEADOW && g !== T.SAND && g !== T.MARSH)) continue;
        if (S.starts.some((s) => Math.hypot(s.x - x, s.y - y) < 8.5) || Math.hypot(x - mid, y - mid) < 6 || kept.some(([u, v]) => Math.hypot(x - u, y - v) < 4)) continue;
        let trees = 0, water = 0, rock = 0, busy = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const near = Math.abs(i) < 2 && Math.abs(j) < 2, t = at(S.terrain, x + i, y + j), o = at(S.nodeK, x + i, y + j); if (wet(t)) water++; if (t === T.ROCK) rock++; if (o === K.TREE && near) trees++; else if (o > 0 && near) busy++; } if (busy) continue;
        const list = (g === T.MARSH ? BOG : g === T.SAND && water > 2 ? SHORE : trees > 1 ? WOODS[S.air] || WOODS[''] : rock > 1 ? CRAG : !trees && !water && !rock && any(c, 51) < 0.13 ? GREAT[S.air] || GREAT[''] : OPEN[S.air] || OPEN['']).split(' '), name = list[Math.floor(any(c, n + 60) * list.length)]; if (name === 'signpost' && luck > 0.5) continue;
        const kinds = PROPS[name][2] || 1, v = (name === 'cairn' ? (S.air === 'steppe' ? 1 : 0) : SAND.has(name) && dry && kinds === 2 ? 1 : Math.floor(any(c, 77) * kinds) % kinds); out.set(`w${x}.${y}.${name}`, [name, x + 0.5 + (any(c, 81) - 0.5) * 0.5, y + 0.5 + (any(c, 82) - 0.5) * 0.5, { v: name === 'ruin' || name === 'columns' ? (dry ? 1 : 0) : v }]); break;
      }
    } return out;
  }
  /** What was set down by hand in the map editor. */
  const placed = () => new Map((S.props || S.placed || []).filter((e) => isProp(e.t)).map((e) => isNature(e.t) ? [`h${e.x}.${e.y}.${e.t}.${e.a || 0}.${e.s || 10}`, [e.t, e.x, e.y, { fixed: true, turn: (e.a || 0) * Math.PI / 8, size: (e.s || 10) / 10 }]] : [`h${e.x}.${e.y}.${e.t}`, [e.t.slice(2), e.x, e.y, { v: Math.floor(any(e.x, e.y * 3) * (PROPS[e.t.slice(2)]?.[2] || 1)), a: sceneryAge(e.t.slice(2)), fixed: true, ...(e.w !== undefined ? { turn: e.w } : {}) }]]));
  /** After the land has changed under the brush: only what is different goes or comes. */
  function lay() { const mine = placed(), all = new Map([...wild()].filter(([, [, x, y]]) => { for (const [, [name, u, v, o]] of mine) if (isNature(name) && Math.hypot(u - x, v - y) < 0.9 + (STONES[name.slice(2)]?.room || 0.4) * (o.size || 1)) return false; return true; })); for (const [k, v] of mine) all.set(k, v); for (const id of [...things.keys()]) if (id[0] !== 's' && !all.has(id)) away(id); for (const [id, [name, x, y, o]] of all) if (things.has(id)) things.get(id).again(); else if (free(x, y, 0.2)) put(id, name, x, y, o); }
  const free = (x, y, r) => { for (const [a, b] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) if (at(S.at, Math.floor(x + a), Math.floor(y + b))) return false; return true; };

  // ── lamps and benches where a street runs from one house to the next ──
  function street(id, from, to, p, a) {
    away('s' + id + '.0'); away('s' + id + '.1'); if (a < 3 || !to) return; const names = streetThings(a, S.players[p]?.line || 'ws'), dx = to.x - from.x, dy = to.y - from.y, l = Math.hypot(dx, dy); if (l < 3.4 || !names.length) return;
    for (let i = 0; i < (a < 5 ? 1 : 2); i++) for (const t of i ? [0.68, 0.6, 0.76] : [0.34, 0.42, 0.26]) { const s = (id + i) % 2 ? 1 : -1, x = from.x + dx * t - dy / l * 0.72 * s, y = from.y + dy * t + dx / l * 0.72 * s, g = at(S.terrain, x | 0, y | 0); if (!free(x, y, 0.35) || at(S.nodeK, x | 0, y | 0) || g < 0 || (g > T.MEADOW && g !== T.SAND)) continue; if (a < 5 && id % 3) break; put('s' + id + '.' + i, names[(id + i) % names.length], x, y, { a, l: S.players[p]?.line || 'ws', v: 0, turn: Math.atan2(dx, dy) + Math.PI / 2 * s, size: 1 }); break; }
  }

  // ── wings: a flight of birds now and then, butterflies from spring to autumn ──
  const birds = 13, flies = Q.level === 'low' ? 0 : 9, wing = new THREE.BufferGeometry(), put3 = [], side = [], tri = (a, b, c, k) => { for (const p of [a, b, c]) put3.push(...p); side.push(...k); };
  for (const s of [-1, 1]) { tri([0, 0, 0.17], [0, 0, -0.10], [s * 0.26, 0, 0.02], [0, 0, 1]); tri([0, 0, -0.10], [s * 0.16, 0, -0.10], [s * 0.26, 0, 0.02], [0, 0.6, 1]); tri([s * 0.26, 0, 0.02], [s * 0.16, 0, -0.10], [s * 0.52, 0, -0.13], [1, 0.6, 2]); } tri([-0.035, 0.01, 0.1], [0.035, 0.01, 0.1], [0, 0.01, 0.28], [0, 0, 0]); tri([-0.03, 0, -0.08], [0.03, 0, -0.08], [0, 0, -0.26], [0, 0, 0]);
  wing.setAttribute('position', new THREE.Float32BufferAttribute(put3, 3)); wing.setAttribute('aWing', new THREE.Float32BufferAttribute(side, 1)); wing.computeVertexNormals();
  const flock = (n, beat, far, c) => { const m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, roughness: 0.9 }), own = fract(float(instanceIndex).mul(0.618)), w = attribute('aWing', 'float'), t = C.U.time.mul(beat).add(own.mul(6.283)); m.positionNode = positionLocal.add(vec3(0, sin(t).mul(w).mul(far).add(abs(sin(t)).mul(w).mul(far * 0.2)), 0)); m.colorNode = C.shade(c(own)); const im = new THREE.InstancedMesh(wing, m, n); im.frustumCulled = false; im.castShadow = n === birds; im.visible = false; scene.add(im); return im; };
  const sea = (() => { let w = 0; for (let k = 0; k < N * N; k += 7) if (wet(S.terrain[k])) w++; return w * 7 / (N * N) > 0.12; })(), high = S.flat ? null : flock(birds, sea ? 5 : 8, 0.09, (o) => (sea ? vec3(0.72, 0.74, 0.76) : vec3(0.028, 0.027, 0.032)).mul(o.mul(0.3).add(0.8))), low = flies && !S.flat ? flock(flies, 15, 0.045, (o) => vec3(0.85, 0.62, 0.12).mul(o.lessThan(0.34).select(vec3(1), o.lessThan(0.67).select(vec3(1.0, 1.35, 6.5), vec3(0.35, 0.8, 5.5))))) : null;
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3(), e3 = new THREE.Euler(); let meadow = [], looked = -9; const EVERY = 46;
  function fly(now, eye, warm) {
    if (high) { const n = Math.floor(now / EVERY), t = now - n * EVERY, way = any(n, 5) * 6.283, off = (any(n, 9) - 0.5) * 9; high.visible = t < 24; if (high.visible) { if (high.userData.n !== n) { high.userData.n = n; high.userData.x = eye.at.x; high.userData.z = eye.at.z; } const d = (t - 12) * 3.1, sx = Math.sin(way), cz = Math.cos(way), X = high.userData.x + sx * d + cz * off, Z = high.userData.z + cz * d - sx * off, sway = Math.sin(t * 0.35) * 2.4;
      for (let i = 0; i < birds; i++) { const row = Math.ceil(i / 2), s = i % 2 ? 1 : -1, a = row * 0.95 + any(i, 3) * 0.35, b = -row * 0.8 + Math.sin(now * 0.7 + i) * 0.15, x = X + cz * (s * a + sway) + sx * b, z = Z - sx * (s * a + sway) + cz * b; m4.compose(p3.set(x, 5.6 + Math.sin(now * 0.9 + i * 1.7) * 0.22 + any(i, 8) * 0.5, z), q4.setFromEuler(e3.set(0, way + Math.sin(t * 0.35 + 1.3) * 0.2, Math.sin(now * 0.5 + i) * 0.12)), s3.setScalar(0.78 * Math.min(1, Math.max(0, (eye.camera.position.distanceTo(p3) - 4.5) / 3)))); high.setMatrixAt(i, m4); } /* none flies right past the glass: it would fill the picture */ high.instanceMatrix.needsUpdate = true; } }
    if (low) { if (now - looked > 1.5 || now < looked) { looked = now; meadow = [...things.values()].filter((t) => t.name === 'flowers' && t.mesh && Math.abs(t.x - eye.at.x) < 16 && Math.abs(t.y - eye.at.z) < 16); } low.visible = warm && meadow.length > 0 && eye.dist < 26; if (low.visible) { for (let i = 0; i < flies; i++) { const f = meadow[i % meadow.length], a = now * (0.5 + any(i, 2) * 0.5) + i * 2.1, r = 0.35 + 0.3 * Math.sin(now * 0.31 + i), x = f.x + Math.cos(a) * r + Math.sin(a * 2.3) * 0.12, z = f.y + Math.sin(a) * r, y = land.heightAt(x, z) + 0.34 + 0.14 * Math.sin(a * 1.9 + i) + 0.05 * Math.sin(now * 7 + i); m4.compose(p3.set(x, y, z), q4.setFromEuler(e3.set(-0.3, -a, 0)), s3.setScalar(0.2)); low.setMatrixAt(i, m4); } low.instanceMatrix.needsUpdate = true; } }
  }
  asked = setTimeout(() => { if (!gone) lay(); }, 0);
  return {
    street, lay, things, nature, get count() { return things.size; },
    /** The piece in the hand, shown where it would come to stand; nothing takes it away. */
    ghost(e) { const k = e && `g${e.t}.${e.x}.${e.y}.${e.a}.${e.s}`; if (k === held) return; if (held) nature.away(held); held = k || ''; if (k) nature.put(k, e.t.slice(2), e.x, e.y, (e.a || 0) * Math.PI / 8, (e.s || 10) / 10); },
    /** warm: is it the time of butterflies? */
    update(now, eye, warm) { near(eye.span); fly(now, eye, warm); if (S.tick - last > 9 || S.tick < last) { last = S.tick; for (const t of [...things.values()]) if (!free(t.x, t.y, Math.min(0.9, t.room * 0.8))) away(t.id); } },
    /** The same after a change of the ground; many calls make one. */
    redo() { clearTimeout(asked); asked = setTimeout(() => { if (!gone) lay(); }, 60); },
    dispose() { gone = true; clearTimeout(asked); for (const id of [...things.keys()]) away(id); nature.dispose(); scene.remove(small, great); for (const f of [high, low]) if (f) { scene.remove(f); f.material.dispose(); f.dispose(); } wing.dispose(); void me; },
  };
}
