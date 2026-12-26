// The houses of a match: which block model stands for which building, how it goes up, takes harm and comes down. Reads the simulation, never writes to it.
// Everything is built by the mason (mason.js) in the background; until a house is there one sees its scaffold.
import * as THREE from 'three/webgpu';
import { positionWorld, vec3 } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BUILDINGS } from '../sim/data.js';
import { stat } from '../sim/sim.js';
import { TEAM } from '../blocks/teams.js';
import { STYLE } from '../blocks/realms.js';
import { BLOCKS, ageOf } from '../blocks/index.js';
import { EAST, WEST, SOUTH, NORTH, PIER, TURNED } from '../blocks/pieces.js';
import { order, whenReady } from './mason.js';

/** Six houses of every kind are enough for a street in which no neighbours are alike. */
const HOMES = 6, PIECES = new Set(['wall', 'gate', 'palisade', 'picket']), FALL = 7, REST = 75;
const ramp = (v, a, b) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Where things lie that stand in the water; the shipyards are drawn for it. */
export const footing = (type) => (BUILDINGS[type].shore || BUILDINGS[type].afloat ? -0.13 : null);
/** The model of a building: of a realm, in an age, in a colour (0–7). v = which of several, m = the neighbours of a wall. */
export function plan(type, realm, age, hue, v = 0, m) { const [r, p, l] = STYLE[realm] || STYLE.aldermark, q = { key: type, a: ageOf(type, age), r, p, l, v: PIECES.has(type) ? 0 : v, team: TEAM[(hue || 0) % 8] }; if (PIECES.has(type)) q.m = m || 0; return q; }
/** What everybody sees in the first minutes, built before the match begins. seats: [{ realm, age, hue }], one's own first. */
export async function firstHouses(seats, told = null) {
  const all = seats.flatMap(({ realm, age, hue }) => ['hall', 'cottage', 'granary', 'sawpit', 'delving', 'field', 'yard'].flatMap((t) => (t === 'cottage' ? [0, 1, 2, 3, 4, 5] : [0]).map((v) => order(plan(t, realm, age, hue, v))))); let done = 0; await Promise.all(all.map((e) => whenReady(e).then(() => told?.(++done, all.length))));
  if (seats[0]) for (const t of Object.keys(BUILDINGS)) if (BLOCKS[t] && !PIECES.has(t) && (BUILDINGS[t].charter || 1) <= seats[0].age + 1) order(plan(t, seats[0].realm, seats[0].age, seats[0].hue));
}

export function createTown({ scene, S, C, Q, land, blocks, fx, built, me, along = null }) {
  const N = S.N, { n, shade } = C, falls = [], ruins = []; let now = 0, room = 0;
  const hue = (p) => S.players[p]?.hue ?? p, realm = (p) => S.players[p].realm, age = (p) => S.players[p].charter;
  // ── scaffolds ──
  const wood = new THREE.MeshStandardNodeMaterial({ roughness: 0.9 }); wood.colorNode = shade(vec3(0.36, 0.24, 0.13).mul(n(positionWorld.xy.mul(0.9)).a.mul(0.8).add(0.6)));
  const frames = new Map(), scaffold = (size, h) => { const key = size + '|' + Math.round(h); let g = frames.get(key); if (!g) { const p = [], s = size / 2 - 0.12, bar = (x, y, z, w, a, d) => p.push(new THREE.BoxGeometry(w, a, d).translate(x, y + a / 2, z)), H = Math.min(3.4, Math.max(0.8, h * 0.8)); for (const a of [-1, 1]) for (const b of [-1, 1]) bar(a * s, 0, b * s, 0.06, H, 0.06); for (let y = 0.5; y < H; y += 0.6) for (const a of [-1, 1]) { bar(0, y, a * s, s * 2, 0.045, 0.045); bar(a * s, y, 0, 0.045, 0.045, s * 2); } g = mergeGeometries(p); frames.set(key, g); } const m = new THREE.Mesh(g, wood); m.castShadow = true; return m; };

  // ── which model ──
  const joins = (x, y) => { if (x < 0 || y < 0 || x >= N || y >= N) return false; const o = S.byId.get(S.at[y * N + x]); return !!o && !o.unit && (BUILDINGS[o.type].wall || o.type === 'tower' || o.type === 'guntower'); };
  /** The neighbours of a piece of wall as pieces.js counts them; more(x, y) = what is only wished for. */
  function links(type, x, y, more = joins) {
    const m = (more(x + 1, y) ? EAST : 0) + (more(x - 1, y) ? WEST : 0) + (more(x, y + 1) ? SOUTH : 0) + (more(x, y - 1) ? NORTH : 0); if (BUILDINGS[type].gate) { const a = (m & 1) + (m >> 1 & 1), b = (m >> 2 & 1) + (m >> 3 & 1); return b > a ? TURNED : 0; }
    return m + ((m === 3 && x % 5 === 0) || (m === 12 && y % 5 === 0) ? PIER : 0);
  }
  /** Taken from the place, so that all players see the same street. */
  const which = (type, x, y) => (type === 'cottage' ? (x * 7 + y * 13 + (x * y >> 2)) % HOMES : 0);
  const wish = (e) => plan(e.type, realm(e.p), age(e.p), hue(e.p), which(e.type, e.tx, e.ty), BUILDINGS[e.type].wall ? links(e.type, e.tx, e.ty) : 0);

  /** The ground around a building, and a way to the nearest one that stood before. Both follow the age. */
  function pave(e, b) {
    const D = BUILDINGS[e.type], a = b.age = age(e.p) || 1; if (D.shore || D.afloat) return; land.tread(e.tx, e.ty, e.size, D.wall ? 0.6 : 1, e.type === 'field' ? 1 : a); if (D.wall || e.type === 'field') return;
    let to = null, least = 15; for (const [id, o] of built) { if (id >= e.id || o.e.p !== e.p || o.e.type === 'field') continue; const d = BUILDINGS[o.e.type]; if (d.wall || d.shore || d.afloat) continue; const l = Math.hypot(o.e.x - e.x, o.e.y - e.y); if (l < least) { least = l; to = o.e; } } if (to) land.path(e.x, e.y, to.x, to.y, a); along?.(e.id, e, to, e.p, a);
  }
  /** Docks look at their water: how many quarter turns bring the open side (towards the viewer in the drawing) over the most of it. */
  const facing = (type, tx, ty, size) => { if (!BUILDINGS[type].shore) return 0; const wet = [0, 0, 0, 0], c = (size - 1) / 2; for (let j = -2; j < size + 2; j++) for (let i = -2; i < size + 2; i++) { const x = tx + i, y = ty + j; if (x < 0 || y < 0 || x >= N || y >= N || !S.paths.open(x, y, 50)) continue; const a = i - c, b = j - c, far = 1 / (1 + Math.max(Math.abs(a), Math.abs(b))); if (b > Math.abs(a) - 0.1) wet[0] += far; if (a > Math.abs(b) - 0.1) wet[1] += far; if (-b > Math.abs(a) - 0.1) wet[2] += far; if (-a > Math.abs(b) - 0.1) wet[3] += far; } return wet.indexOf(Math.max(...wet)) * Math.PI / 2; };
  const strip = (b) => { if (b.mesh) blocks.drop(b.mesh); b.mesh = null; };
  function dress(b, g) { const { e } = b; g.position.set(e.x, b.y, e.y); g.rotation.y = b.turn ??= facing(e.type, e.tx, e.ty, e.size); if (e.type === 'field') g.traverse((m) => { m.castShadow = false; }); const D = BUILDINGS[e.type]; if (!D.wall && !D.shore && !D.afloat) { const m = blocks.yardOf(b.entry, b.q, e.x, e.y, b.y, land.heightAt, e.type === 'field' ? 0 : 1); g.add(m); b.yard = m.userData; } else b.yard = null; scene.add(g); b.mesh = g; }

  /** Shows a building as it is now, and returns { mesh, y, tall }. */
  function show(e) {
    let b = built.get(e.id); const D = BUILDINGS[e.type]; if (!b) { b = { e, y: footing(e.type) ?? (D.wall ? land.heightAt(e.x, e.y) : land.level(e.tx, e.ty, e.size)), tall: 1.2, mesh: null, frame: null, name: '', asked: -99, broken: false, near: false }; built.set(e.id, b); pave(e, b); }
    if (S.tick - b.asked > 9 || S.tick < b.asked) { b.asked = S.tick; if (b.age !== age(e.p)) pave(e, b); b.wish = wish(e); b.want = order(b.wish, !b.mesh); }
    const full = stat(S, e.p, e.type).hp, harm = e.done && e.type !== 'field' ? Math.min(1, Math.max(0, 1.15 - e.hp / full * 1.5)) : 0;
    if (b.want.ready && !b.want.wrong && b.want.name !== b.name && (room > 0 || !b.mesh)) {
      room--; const grown = b.name && b.q.a !== b.wish.a; strip(b); b.name = b.want.name; b.entry = b.want; b.q = b.wish; b.rubble = null; b.broken = false; b.tall = Math.min(b.entry.tall, 4.4); dress(b, blocks.stand(b.entry, b.q)); fx.fires.delete(e.id); if (grown && e.done && !D.wall) fx.dust(e.x, e.y, e.size); if (b.frame) { scene.remove(b.frame); b.frame = null; }
    }
    // Shot at: soot first, then pieces come off; mended again it closes up.
    if (b.mesh && harm > 0.12) { b.rubble ||= order({ ...b.q, broken: true, seed: 1 + e.id % 3 }); if (!b.broken && harm > 0.3 && b.rubble.ready && !b.rubble.wrong) { strip(b); b.broken = true; dress(b, blocks.ruined(b.entry, b.rubble, b.q, harm * 0.8, -1)); fx.dust(e.x, e.y, Math.min(2, e.size)); } } if (b.broken && harm < 0.22) { strip(b); b.broken = false; dress(b, blocks.stand(b.entry, b.q)); }
    if (!e.done && !b.frame && e.type !== 'field' && !D.wall && (b.mesh || S.tick - b.asked >= 0)) { b.frame = scaffold(e.size, b.mesh ? b.tall : 1.4); b.frame.position.set(e.x, b.y, e.y); scene.add(b.frame); } if (e.done && b.frame) { scene.remove(b.frame); b.frame = null; fx.dust(e.x, e.y, e.size); }
    if (b.mesh) {
      const d = b.mesh.userData.data; d.raised = e.done ? 1 : 0.1 + e.progress * 0.9; d.burnt = Math.min(1, harm * 1.5); if (b.yard) b.yard.raised = d.raised; if (b.broken && Math.abs(d.hurt - harm * 0.8) > 0.02) b.mesh.userData.set(harm * 0.8, -1);
      if (e.done) { let f = fx.fires.get(e.id); if (!f && (b.entry.fumes.length || harm > 0.4)) fx.fires.set(e.id, f = { x: e.x, y: b.y, z: e.y, smoke: b.entry.fumes, coal: b.q.a > 4, fire: [], size: e.size, tall: b.entry.tall, body: b.entry.solid, burn: 0 }); if (f) f.burn = harm > 0.4 ? harm : 0; }
    }
    return b;
  }

  // ── buildings that come down ──
  function topple(e) {
    const b = built.get(e.id); if (!b) return; along?.(e.id, e, null, 0, 0); built.delete(e.id); fx.fires.delete(e.id); if (b.frame) scene.remove(b.frame); const { type } = b.e, size = b.e.size, wall = BUILDINGS[type].wall; if (!b.mesh || type === 'field' || !b.e.done) { strip(b); fx.dust(b.e.x, b.e.y, size); return; }
    const f = { b, at: now, set: null, tx: b.e.tx, ty: b.e.ty, size, wall, wet: footing(type) !== null }; falls.push(f); fx.crash(b.e.x, b.e.y, wall ? 0.8 : size, Math.min(b.tall, 4));
    const rubble = b.rubble || order({ ...b.q, broken: true, seed: 1 + b.e.id % 3 }, true); whenReady(rubble).then(() => { if (!falls.includes(f)) return; if (rubble.wrong) { f.at = -1e9; return; } if (!b.broken) { strip(b); dress(b, blocks.ruined(b.entry, rubble, b.q, 0.2, -1)); } f.at = Math.max(f.at, now - 0.2); f.set = b.mesh.userData.set; });
  }
  function wreck() {
    for (let i = falls.length - 1; i >= 0; i--) { const f = falls[i], t = now - f.at; if (t < 0 || t > 1e6) { strip(f.b); falls.splice(i, 1); continue; } if (!f.set) continue; const low = f.last ?? 0; f.set(1, Math.min(t, FALL)); if (t > 0.55 && low <= 0.55) fx.crash(f.b.e.x, f.b.e.y, f.wall ? 0.5 : f.size, 0.8); f.last = t; if (t >= FALL) { falls.splice(i, 1); ruins.push(f); } }
    for (let i = ruins.length - 1; i >= 0; i--) { const r = ruins[i], t = now - r.at; if (t > REST || t < 0 || (S.tick % 10 === 0 && covered(r))) { strip(r.b); ruins.splice(i, 1); continue; } r.b.mesh.position.y = r.b.y - 1.2 * ramp(t, REST - 9, REST); }
  }
  const covered = (r) => { for (let y = r.ty; y < r.ty + r.size; y++) for (let x = r.tx; x < r.tx + r.size; x++) if (S.at[y * N + x]) return true; return false; };
  function drop(id) { const b = built.get(id); if (!b) return; along?.(id, null, null, 0, 0); strip(b); if (b.frame) scene.remove(b.frame); fx.fires.delete(id); built.delete(id); }

  /** What would stand here, as a see-through picture of it: a group that remembers its name in userData.as. */
  function ghost(type, m = 0) {
    const g = new THREE.Group(), q = plan(type, realm(me), age(me), hue(me), 0, m), e = order(q, true), put = () => { if (g.userData.gone) return; g.clear(); if (e.wrong) return; const b = blocks.stand(e, q), see = blocks.coat('see'); b.userData.data.ghost = g.userData.ghost || 1; b.children.forEach((c, i) => { if (!i) c.material = see; c.castShadow = false; c.renderOrder = 2; /* after the water, or a dock would drown in it */ }); g.add(b); g.userData.body = b; };
    g.userData = { as: type + m, body: null, ghost: 1, gone: false, say(k) { g.userData.ghost = k; if (g.userData.body) g.userData.body.userData.data.ghost = k; }, drop() { g.userData.gone = true; if (g.userData.body) blocks.drop(g.userData.body); g.parent?.remove(g); } };
    if (e.ready) put(); else { g.add(scaffold(BUILDINGS[type].size, 1.4)); whenReady(e).then(put); } return g;
  }
  /** Any building, just to look at: the halls in the map editor. */
  function sample(type, who, color, a = 1) { const g = new THREE.Group(), q = plan(type, who, a, color), e = order(q); g.userData.drop = () => { g.userData.gone = true; for (const c of [...g.children]) blocks.drop(c); g.parent?.remove(g); }; whenReady(e).then(() => { if (!e.wrong && !g.userData.gone) g.add(blocks.stand(e, q)); }); return g; }

  return { show, topple, wreck, drop, ghost, links, joins, facing, sample, tick(t) { now = t; room = 2; }, dispose() { for (const b of built.values()) strip(b); for (const f of [...falls, ...ruins]) strip(f.b); falls.length = ruins.length = 0; } };
}
