// The houses of a match: which block model stands for which building, how it goes up, takes harm and comes down. Reads the simulation, never writes to it.
// Everything is built by the mason (mason.js) in the background; until a house is there one sees its scaffold.
import * as THREE from 'three/webgpu';
import { positionWorld, smoothstep, vec3 } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BUILDINGS } from '../sim/data.js';
import { stat } from '../sim/sim.js';
import { TEAM } from '../blocks/teams.js';
import { STYLE } from '../blocks/realms.js';
import { lineOf } from '../sim/state.js';
import { createPowers, partsOf } from './powers.js';
import { BLOCKS, ageOf } from '../blocks/index.js';
import { EAST, WEST, SOUTH, NORTH, PIER, TURNED } from '../blocks/pieces.js';
import { order, whenReady } from './mason.js';
import { WATER } from './water.js';

/** Six houses of every kind are enough for a street in which no neighbours are alike. */
const HOMES = 6, PIECES = new Set(['wall', 'gate', 'palisade', 'picket']), FALL = 7, REST = 75;
const ramp = (v, a, b) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Where things lie that stand in the water; the shipyards are drawn for it. */
export const footing = (type) => (BUILDINGS[type].shore || BUILDINGS[type].afloat ? -0.13 : null);
/** The model of a building: of a realm, in an age, in a colour (0–7). v = which of several, m = the neighbours of a wall, l = its government. */
export function plan(type, realm, age, hue, v = 0, m, l = lineOf(realm)) { const [r, p] = STYLE[realm] || STYLE.aldermark, q = { key: type, a: ageOf(type, age), r, p, l, v: PIECES.has(type) ? 0 : v, team: TEAM[(hue || 0) % 16] }; if (PIECES.has(type)) q.m = m || 0; return q; }
/** What everybody sees in the first minutes, built before the match begins. seats: [{ realm, age, hue, line }], one's own first. */
export async function firstHouses(seats, told = null) {
  const all = seats.flatMap(({ realm, age, hue, line }) => ['hall', 'cottage', 'granary', 'sawpit', 'delving', 'field', 'yard'].flatMap((t) => (t === 'cottage' ? [0, 1, 2, 3, 4, 5] : [0]).flatMap((v) => { const q = plan(t, realm, age, hue, v, undefined, line); return (partsOf(q) || [q]).map((o) => order(o)); }))); let done = 0; await Promise.all(all.map((e) => whenReady(e).then(() => told?.(++done, all.length))));
  if (seats[0]) for (const t of Object.keys(BUILDINGS)) if (BLOCKS[t] && !PIECES.has(t) && (BUILDINGS[t].charter || 1) <= seats[0].age + 1) order(plan(t, seats[0].realm, seats[0].age, seats[0].hue, 0, undefined, seats[0].line));
}

export function createTown({ scene, S, C, Q, land, blocks, fx, built, me, along = null }) {
  const N = S.N, { n, shade } = C, falls = [], ruins = []; let now = 0, room = 0;
  const hue = (p) => S.players[p]?.hue ?? p, realm = (p) => S.players[p].realm, age = (p) => S.players[p].charter, line = (p) => S.players[p].line, powers = createPowers({ scene, blocks, fx, land }, C), wrecks = new Set(); let last = -1;
  // ── scaffolds ──
  const wood = new THREE.MeshStandardNodeMaterial({ roughness: 0.9 }); wood.colorNode = shade(vec3(0.36, 0.24, 0.13).mul(C.calm(positionWorld.xy.mul(0.9)).a.mul(0.8).add(0.6)));
  const frames = new Map(), scaffold = (size, h) => { const key = size + '|' + Math.round(h); let g = frames.get(key); if (!g) { const p = [], s = size / 2 - 0.12, bar = (x, y, z, w, a, d) => p.push(new THREE.BoxGeometry(w, a, d).translate(x, y + a / 2, z)), H = Math.min(3.4, Math.max(0.8, h * 0.8)); for (const a of [-1, 1]) for (const b of [-1, 1]) bar(a * s, 0, b * s, 0.06, H, 0.06); for (let y = 0.5; y < H; y += 0.6) for (const a of [-1, 1]) { bar(0, y, a * s, s * 2, 0.045, 0.045); bar(a * s, y, 0, 0.045, 0.045, s * 2); } g = mergeGeometries(p); frames.set(key, g); } const m = new THREE.Mesh(g, wood); m.castShadow = true; return m; };

  // ── the ground they stand on ──
  const stone = new THREE.MeshStandardNodeMaterial({ roughness: 0.95 }), P = positionWorld, course = P.y.mul(7.5).fract(); stone.colorNode = shade(vec3(0.33, 0.30, 0.26).mul(C.calm(P.xz.add(P.y).mul(0.7)).a.mul(0.7).add(0.62)).mul(smoothstep(0.0, 0.12, course).mul(0.35).add(0.65)));
  const foot = new THREE.CylinderGeometry(Math.SQRT1_2, Math.SQRT1_2, 1, 4, 1, true).rotateY(Math.PI / 4).translate(0, -0.5, 0).toNonIndexed(); foot.computeVertexNormals(); const lid = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  /** A wall follows the ground it stands on. */
  const onWall = (x, y) => Math.max(land.heightAt(x + 0.5, y + 0.5), land.lies(x, y, 1).top - 0.3);
  /** Evens out the ground for a building and returns how high its floor lies. Under a dock the ground is only cut away, so that its deck stays above it. */
  function found(e) {
    const D = BUILDINGS[e.type]; if (D.wall) return onWall(e.tx, e.ty); if (D.afloat) return footing(e.type); const y = land.level(e.tx, e.ty, e.size, D.shore ? 0.045 : null);
    for (const o of built.values()) { const far = (o.e.size + e.size) / 2 + 3.2; if (Math.abs(o.e.x - e.x) < far && Math.abs(o.e.y - e.y) < far) o.loose = true; } return footing(e.type) ?? y;
  }
  /** Where the ground falls away under an edge, a stone base goes down to it; at the water it is a quay with a floor of its own. */
  function base(b) {
    const { e } = b, D = BUILDINGS[e.type]; if (!b.mesh) return; if (b.foot) { b.foot.removeFromParent(); b.foot = null; } if (D.shore || D.afloat) return; const { low } = land.lies(e.tx, e.ty, e.size), deep = b.y - low; if (deep < 0.05) return;
    const m = b.foot = new THREE.Mesh(foot, stone); m.castShadow = m.receiveShadow = true; let w = e.size - 0.02, d = w; if (D.wall) { const l = links(e.type, e.tx, e.ty) & 15; w = D.gate ? (l & TURNED ? 0.5 : 1) : l & (EAST | WEST) ? 1 : 0.5; d = D.gate ? (l & TURNED ? 1 : 0.5) : l & (NORTH | SOUTH) ? 1 : 0.5; } m.scale.set(w, deep + 0.12, d); m.position.y = 0.01; b.mesh.add(m); if (low < WATER && !D.wall && !b.t?.hole) { const f = new THREE.Mesh(lid, stone); f.receiveShadow = true; f.position.y = -0.025 / (deep + 0.12); m.add(f); }
  }
  /** The ground next to it has changed. */
  function settle(b) {
    b.loose = false; const { e } = b; if (BUILDINGS[e.type].wall) b.y = onWall(e.tx, e.ty); b.mesh.position.y = b.y; if (b.frame) b.frame.position.y = b.y; if (b.lawn) blocks.drape(b.lawn, e.x, e.y, b.y, land.heightAt); else if (b.rigged) powers.yard(b.t, b.mesh, 1); base(b);
  }
  /** The land has been shaped anew, as the map editor does: everything asks for its ground again. */
  function resettle() { for (const b of built.values()) { b.y = found(b.e); if (b.t) b.t.level = b.y; b.loose = true; } }

  // ── which model ──
  const joins = (x, y) => { if (x < 0 || y < 0 || x >= N || y >= N) return false; const o = S.byId.get(S.at[y * N + x]); return !!o && !o.unit && (BUILDINGS[o.type].wall || o.type === 'tower' || o.type === 'guntower'); };
  /** The neighbours of a piece of wall as pieces.js counts them; more(x, y) = what is only wished for. */
  function links(type, x, y, more = joins) {
    const m = (more(x + 1, y) ? EAST : 0) + (more(x - 1, y) ? WEST : 0) + (more(x, y + 1) ? SOUTH : 0) + (more(x, y - 1) ? NORTH : 0); if (BUILDINGS[type].gate) { const a = (m & 1) + (m >> 1 & 1), b = (m >> 2 & 1) + (m >> 3 & 1); return b > a ? TURNED : 0; }
    return m + ((m === 3 && x % 5 === 0) || (m === 12 && y % 5 === 0) ? PIER : 0);
  }
  /** Taken from the place, so that all players see the same street. */
  const which = (type, x, y) => (type === 'cottage' ? (x * 7 + y * 13 + (x * y >> 2)) % HOMES : 0);
  const wish = (e, b) => plan(e.type, realm(e.p), age(e.p), hue(e.p), b.v ??= which(e.type, e.tx, e.ty), BUILDINGS[e.type].wall ? links(e.type, e.tx, e.ty) : 0, line(e.p));

  /** The ground around a building, and a way to the nearest one that stood before. Both follow the age. */
  function pave(e, b) {
    const D = BUILDINGS[e.type], a = b.age = age(e.p) || 1; b.line = line(e.p); if (D.shore || D.afloat) { land.deck(e.tx, e.ty, e.size); return; } land.tread(e.tx, e.ty, e.size, D.wall ? 0.6 : 1, e.type === 'field' ? 1 : a); if (D.wall || e.type === 'field') return;
    let to = null, least = 15; for (const [id, o] of built) { if (id >= e.id || o.e.p !== e.p || o.e.type === 'field') continue; const d = BUILDINGS[o.e.type]; if (d.wall || d.shore || d.afloat) continue; const l = Math.hypot(o.e.x - e.x, o.e.y - e.y); if (l < least) { least = l; to = o.e; } } if (to) land.path(e.x, e.y, to.x, to.y, a); along?.(e.id, e, to, e.p, a);
  }
  /** Docks look at their water: how many quarter turns bring the open side (towards the viewer in the drawing) over the most of it. */
  const facing = (type, tx, ty, size) => { if (!BUILDINGS[type].shore) return 0; const wet = [0, 0, 0, 0], c = (size - 1) / 2; for (let j = -2; j < size + 2; j++) for (let i = -2; i < size + 2; i++) { const x = tx + i, y = ty + j; if (x < 0 || y < 0 || x >= N || y >= N || !S.paths?.open(x, y, 50)) continue; const a = i - c, b = j - c, far = 1 / (1 + Math.max(Math.abs(a), Math.abs(b))); if (b > Math.abs(a) - 0.1) wet[0] += far; if (a > Math.abs(b) - 0.1) wet[1] += far; if (-b > Math.abs(a) - 0.1) wet[2] += far; if (-a > Math.abs(b) - 0.1) wet[3] += far; } return wet.indexOf(Math.max(...wet)) * Math.PI / 2; };
  const strip = (b) => { if (b.t) { powers.gone(b.t); powers.away(b.t); b.t.mesh = null; } if (b.mesh) { blocks.drop(b.mesh); land.stale(b.e.tx - 1, b.e.ty - 1, b.e.size + 2); } b.mesh = null; };
  /** A building that flies or goes underground stands there in parts. */
  function rig(b, harm = 0) { const { e } = b, t = b.t, at = b.mesh?.position.clone(), g = (t.mesh = null, powers.stand(t, b.q, harm, -1, 1 + e.id % 3)); g.position.set(t.x, b.y, t.y); if (at && t.air) g.position.copy(at); if (b.mesh) { powers.gone({ ...t, mesh: b.mesh }); blocks.drop(b.mesh); } b.mesh = t.mesh = g; b.yard = b.lawn = null; powers.yard(t, g, 1); powers.settle(t); scene.add(g); base(b); }
  /** Whole again, or with holes in it: harm 0–1. */
  const redo = (b, harm = 0) => { if (b.rigged) rig(b, harm); else { strip(b); dress(b, harm ? blocks.ruined(b.entry, b.rubble, b.q, harm, -1) : blocks.stand(b.entry, b.q)); } };
  const seed = (e) => 1 + e.id % 3, shattered = (b) => (b.rigged ? partsOf(b.q, true, seed(b.e)).at(-1) : { ...b.q, broken: true, seed: seed(b.e) });
  /** How high a ship has to fly to get over whatever stands on the next few tiles of its way: not higher, or it would leave the picture. */
  function over(e, a) {
    const dx = e.to.x - a.x, dy = e.to.y - a.y, l = Math.hypot(dx, dy) || 1, k = Math.min(1, 5 / l), ux = dx * k, uy = dy * k, q = ux * ux + uy * uy || 1, here = Math.max(0, land.heightAt(a.x, a.y)); let top = 2.6;
    for (const o of built.values()) { if (o.e === e || !o.mesh || o.t?.air || o.t?.hole) continue; const x = o.e.x - a.x, y = o.e.y - a.y, m = Math.min(1, Math.max(0, (x * ux + y * uy) / q)); if (Math.hypot(x - ux * m, y - uy * m) < (e.size + o.e.size) * 0.52) top = Math.max(top, o.y + (o.entry?.tall || o.tall) + 0.35 - here); } return Math.min(6.5, top);
  }
  /** Takes off, lands, closes its doors, calls the menders: whatever the simulation says it is doing. */
  function act(b, alpha) {
    const { e } = b, t = b.t; if (!t || !b.mesh) return; t.mesh = b.mesh; const up = e.sky === 1 || e.sky === 2; if (e.sky) { t.x = e.px + (e.x - e.px) * alpha; t.y = e.py + (e.y - e.py) * alpha; } else { t.x = e.x; t.y = e.y; }
    if (b.rigged === 'fly') { if (up) { if (!t.air) { if (e.sky === 2) powers.jump(t, 'up'); else powers.rise(t); } else if (!t.air.up) t.air.up = true; } else if (t.air?.up) { b.y = t.level = found(e); b.loose = true; pave(e, b); powers.sink(t); } t.roam = e.sky === 2; t.cruise = e.sky === 2 && !!e.to && Math.hypot(e.to.x - e.x, e.to.y - e.y) > 1.6 && over(e, t.air || t); }
    else if (b.rigged === 'hide') { const down = e.hid === 1 || e.hid === 2; if (down && !t.hole && e.hid === 2) { powers.jump(t, 'down'); powers.settle(t); } else if (down !== !!t.hole?.down) powers.hide(t, down); }
    if (b.power === 'mend') { const full = stat(S, e.p, e.type).hp, on = e.done && e.hp < full && S.tick - (e.hitAt ?? -999) > 200 && !S.players[e.p].revolt; if (on && !t.mend && e.size > 1 && crews < 9) { powers.mend(t, 1, b.q.team); t.mend.led = true; } else if (!on && t.mend) { powers.away(t); b.mesh.userData.data.mend = 0; } if (t.mend) t.mend.share = Math.max(0.01, 1 - e.hp / full); }
  }
  let crews = 0;
  function dress(b, g) { const { e } = b; g.position.set(e.x, b.y, e.y); g.rotation.y = b.turn ??= facing(e.type, e.tx, e.ty, e.size); if (e.type === 'field') g.traverse((m) => { m.castShadow = false; }); land.stale(e.tx - 1, e.ty - 1, e.size + 2); const D = BUILDINGS[e.type]; if (!D.wall && !D.shore && !D.afloat) { const m = blocks.yardOf(b.entry, b.q, e.x, e.y, b.y, land.heightAt, e.type === 'field' ? 0 : 1); g.add(m); b.yard = m.userData; b.lawn = m; } else b.yard = b.lawn = null; scene.add(g); b.mesh = g; base(b); }

  /** Shows a building as it is now, and returns { mesh, y, tall }. alpha = how far between two steps. */
  function show(e, alpha = 1) {
    let b = built.get(e.id); const D = BUILDINGS[e.type]; if (!b) { b = { e, y: found(e), tall: 1.2, mesh: null, frame: null, name: '', asked: -99, broken: false, near: false }; built.set(e.id, b); pave(e, b); }
    if (S.tick - b.asked > 9 || S.tick < b.asked) { b.asked = S.tick; if (b.age !== age(e.p) || (b.line !== line(e.p) && age(e.p) > 5)) pave(e, b); b.wish = wish(e, b); const kind = powers.power(b.wish), all = e.done || e.progress > 0.6 ? partsOf(b.wish) : null; b.next = e.done && all ? kind : ''; b.kind = kind; b.parts = (all || [b.wish]).map((q) => order(q, !b.mesh)); if (!b.next && all) order(b.wish, true); b.want = b.next ? b.parts[0] : order(b.wish, !b.mesh); }
    const full = stat(S, e.p, e.type).hp, harm = e.done && e.type !== 'field' ? Math.min(1, Math.max(0, 1.15 - e.hp / full * 1.5)) : 0;
    if (b.want.ready && !b.want.wrong && b.want.name !== b.name && (room > 0 || !b.mesh) && (!b.next || b.parts.every((o) => o.ready && !o.wrong))) {
      room--; const grown = b.name && (b.q.a !== b.wish.a || b.q.l !== b.wish.l), fresh = !b.t; strip(b); b.name = b.want.name; b.entry = b.want; b.q = b.wish; b.rubble = null; b.broken = false; b.rigged = b.next; b.power = e.done ? b.kind : ''; b.tall = Math.min(b.entry.tall, 4.4);
      if (b.power) { b.t ||= { x: e.x, y: e.y, w: e.size, d: e.size, mesh: null, air: null, hole: null, mend: null, level: b.y }; if (b.rigged !== 'fly') b.t.air = null; if (b.rigged !== 'hide') b.t.hole = null; if (b.rigged && fresh && e.sky === 2) powers.jump(b.t, 'up'); if (b.rigged && fresh && e.hid === 2) powers.jump(b.t, 'down'); } else b.t = null;
      redo(b); fx.fires.delete(e.id); if (grown && e.done && !D.wall) fx.dust(e.x, e.y, e.size); if (b.frame) { scene.remove(b.frame); b.frame = null; }
    }
    // Shot at: soot first, then pieces come off; mended again it closes up.
    if (b.mesh && harm > 0.12) { b.rubble ||= order(shattered(b)); if (!b.broken && harm > 0.3 && b.rubble.ready && !b.rubble.wrong) { b.broken = true; redo(b, harm * 0.8); fx.dust(e.x, e.y, Math.min(2, e.size)); if (b.rigged) { order(b.q); order({ ...b.q, broken: true, seed: seed(e) }); } /* for the day it falls */ } } if (b.broken && harm < (b.power === 'mend' ? 0.02 : 0.22)) { b.broken = false; redo(b); } act(b, alpha);
    if (!e.done && !b.frame && e.type !== 'field' && !D.wall && (b.mesh || S.tick - b.asked >= 0)) { b.frame = scaffold(e.size, b.mesh ? b.tall : 1.4); b.frame.position.set(e.x, b.y, e.y); scene.add(b.frame); } if (e.done && b.frame) { scene.remove(b.frame); b.frame = null; fx.dust(e.x, e.y, e.size); }
    if (b.loose && b.mesh && !b.t?.air) settle(b);
    if (b.mesh) {
      const d = b.mesh.userData.data; d.raised = e.done ? 1 : 0.1 + e.progress * 0.9; d.burnt = Math.min(1, harm * 1.5); if (b.yard) b.yard.raised = d.raised; if (b.broken && Math.abs(d.hurt - harm * 0.8) > 0.02) b.mesh.userData.set(harm * 0.8, -1);
      if (e.done) { let f = fx.fires.get(e.id); if (!f && (b.entry.fumes.length || harm > 0.4)) fx.fires.set(e.id, f = { x: e.x, y: b.y, z: e.y, smoke: b.entry.fumes, coal: b.q.a > 4, fire: [], size: e.size, tall: b.entry.tall, body: b.entry.solid, burn: 0 }); if (f) { f.burn = harm > 0.4 ? harm : 0; const a = b.t?.air; if (a) { f.x = a.x; f.z = a.y; f.y = b.mesh.position.y + a.h; } else if (!b.t?.hole) { f.x = e.x; f.z = e.y; f.y = b.y; } if (b.t?.hole) fx.fires.delete(e.id); } }
    }
    return b;
  }

  // ── buildings that come down ──
  function topple(e) {
    const b = built.get(e.id); if (!b) return; along?.(e.id, e, null, 0, 0); built.delete(e.id); land.leave(e.tx, e.ty); const a = b.t?.air; b.sunk = !!b.t?.hole; if (a && a.h > 0.3 && b.mesh) { fx.fires.delete(e.id); wrecks.add(b.t); b.t.roam = false; b.t.x = a.x; b.t.y = a.y; b.e = { ...b.e, x: a.x, y: a.y, tx: Math.round(a.x - b.e.size / 2), ty: Math.round(a.y - b.e.size / 2) }; b.y = Math.max(0, land.heightAt(a.x, a.y)); fx.blast(a.x, a.y, 1.2); powers.crash(b.t, () => { wrecks.delete(b.t); collapse(e, b); }); return; } collapse(e, b); }
  function collapse(e, b) {
    fx.fires.delete(e.id); if (b.frame) scene.remove(b.frame); const { type } = b.e, size = b.e.size, wall = BUILDINGS[type].wall; if (!b.mesh || type === 'field' || !b.e.done) { strip(b); fx.dust(b.e.x, b.e.y, size); return; }
    const f = { b, at: now, set: null, tx: b.e.tx, ty: b.e.ty, size, wall, wet: footing(type) !== null }; falls.push(f); if (f.wet) land.deck(f.tx, f.ty, size, false); if (e.blast) f.quiet = true; /* the wave of a missile has dust enough */ else if (f.wet) { fx.crash(b.e.x, b.e.y, size * 0.5, Math.min(b.tall, 2), b.q.a > 4); for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) if (S.paths?.open(b.e.tx + i, b.e.ty + j, 50)) fx.splash(b.e.tx + i + 0.5, b.e.ty + j + 0.5, 1.6); } /* over the water there is spray and little dust */ else if (b.sunk) fx.blast(b.e.x, b.e.y, size * 0.42); /* the doors burst from inside */ else fx.crash(b.e.x, b.e.y, wall ? 0.8 : size, Math.min(b.tall, 4), b.q.a > 4);
    const parts = b.rigged, rubble = (!parts && b.rubble) || order({ ...b.q, broken: true, seed: seed(b.e) }, true), whole = parts ? order(b.q, true) : b.entry; Promise.all([whenReady(rubble), whenReady(whole)]).then(() => { if (!falls.includes(f)) return; if (parts) { b.entry = whole; b.broken = false; b.rigged = ''; if (whole.wrong) rubble.wrong = true; } if (rubble.wrong) { f.at = -1e9; return; } if (!b.broken) { strip(b); dress(b, blocks.ruined(b.entry, rubble, b.q, 0.2, -1)); } f.at = b.sunk ? now - FALL + 0.12 : Math.max(f.at, now - 0.2); /* what was underground does not stand up once more to fall over */ f.set = b.mesh.userData.set; });
  }
  function wreck() {
    for (let i = falls.length - 1; i >= 0; i--) { const f = falls[i], t = now - f.at; if (t < 0 || t > 1e6) { strip(f.b); falls.splice(i, 1); continue; } if (!f.set) continue; const low = f.last ?? 0; f.set(1, Math.min(t, FALL)); if (t > 0.55 && low <= 0.55 && !f.quiet) fx.crash(f.b.e.x, f.b.e.y, f.wall ? 0.5 : f.size, 0.8, false, true); f.last = t; if (t >= FALL) { falls.splice(i, 1); ruins.push(f); } }
    for (let i = ruins.length - 1; i >= 0; i--) { const r = ruins[i], t = now - r.at; if (t > REST || t < 0 || (S.tick % 10 === 0 && covered(r))) { strip(r.b); ruins.splice(i, 1); continue; } r.b.mesh.position.y = r.b.y - 1.2 * ramp(t, REST - 9, REST); }
  }
  const covered = (r) => { for (let y = r.ty; y < r.ty + r.size; y++) for (let x = r.tx; x < r.tx + r.size; x++) if (S.at[y * N + x]) return true; return false; };
  function drop(id) { const b = built.get(id); if (!b) return; land.leave(b.e.tx, b.e.ty); if (footing(b.e.type) !== null) land.deck(b.e.tx, b.e.ty, b.e.size, false); along?.(id, null, null, 0, 0); strip(b); if (b.frame) scene.remove(b.frame); fx.fires.delete(id); built.delete(id); }
  /** Something hits closed blast doors. */
  const knock = (id) => { const b = built.get(id); if (b?.t?.hole) powers.knock(b.t, 0.5); };
  /** Once a picture, after all have been shown: moves what is on its way. */
  function move() { const dt = last < 0 || now < last ? 0 : Math.min(0.25, now - last), all = [...wrecks]; last = now; crews = 0; for (const b of built.values()) if (b.t && b.mesh && (b.t.air || b.t.hole || b.t.mend)) { all.push(b.t); if (b.t.mend) crews++; } powers.step(all, dt, (what, t) => { if (what === 'landed') t.roam = false; }); }

  /** What would stand here, as a see-through picture of it: a group that remembers its name in userData.as. */
  function ghost(type, m = 0) {
    const g = new THREE.Group(), q = plan(type, realm(me), age(me), hue(me), 0, m, line(me)), e = order(q, true), put = () => { if (g.userData.gone) return; g.clear(); if (e.wrong) return; const b = blocks.stand(e, q), see = blocks.coat('see'); b.userData.data.ghost = g.userData.ghost || 1; b.children.forEach((c, i) => { if (!i) c.material = see; c.castShadow = false; c.renderOrder = 2; /* after the water, or a dock would drown in it */ }); g.add(b); g.userData.body = b; };
    g.userData = { as: type + m, body: null, ghost: 1, gone: false, say(k) { g.userData.ghost = k; if (g.userData.body) g.userData.body.userData.data.ghost = k; }, drop() { g.userData.gone = true; if (g.userData.body) blocks.drop(g.userData.body); g.parent?.remove(g); } };
    if (e.ready) put(); else { g.add(scaffold(BUILDINGS[type].size, 1.4)); whenReady(e).then(put); } return g;
  }
  /** Any building, just to look at: the halls in the map editor. */
  function sample(type, who, color, a = 1) { const g = new THREE.Group(), q = plan(type, who, a, color), e = order(q); g.userData.drop = () => { g.userData.gone = true; for (const c of [...g.children]) blocks.drop(c); g.parent?.remove(g); }; whenReady(e).then(() => { if (!e.wrong && !g.userData.gone) g.add(blocks.stand(e, q)); }); return g; }

  /** How high the picture of a building still to be built has to lie to be seen whole on ground that is not even yet. */
  const atop = (type, x, y) => footing(type) ?? (BUILDINGS[type].wall ? onWall(x, y) : Math.max(0.1, land.lies(x, y, BUILDINGS[type].size).top)) + 0.04;
  return { floor: atop, resettle, show, move, knock, topple, wreck, drop, ghost, links, joins, facing, sample, tick(t) { now = t; room = 2; }, dispose() { for (const b of built.values()) strip(b); for (const t of wrecks) if (t.mesh) blocks.drop(t.mesh); powers.stop(); for (const f of [...falls, ...ruins]) strip(f.b); falls.length = ruins.length = 0; } };
}
