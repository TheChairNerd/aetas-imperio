// Draws one match as one player sees it. Reads the simulation, never writes to it.
import * as THREE from 'three/webgpu';
import { createShared, TEAM } from './shared.js';
import { createScene, createEye } from './stage.js';
import { createLand } from './land.js';
import { sheaf, boulder, rockMaterial } from './green.js';
import { createHouses, bringAge, exists, setsOf } from './houses.js';
import { createBlocks } from './blocks.js';
import { createScenery } from './scenery.js';
import { createTown } from './town.js';
import { createTroops, POSE, shoots, lookOf } from './troops.js';
import { createEffects } from './effects.js';
import { createAtom } from './atom.js';
import { UNITS, BUILDINGS, REALMS, TPS } from '../sim/data.js';
/** What comes out of a barrel: 1 fire and a cloud, 2 a short flash, 3 light. */
const FLASH = { gun: 1, cannon: 1, shell: 1, rocket: 1, bullet: 2, bomb: 0, plasma: 3, beam: 3 };
const HIGH = 2.7;      // how high aircraft fly
import { yearAt } from '../sim/modes.js';
import { K, T } from '../sim/map.js';
import { stat } from '../sim/sim.js';

const ramp = (v, a, b) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export function createView(stage, S, me, { all = false, edit = false, old = false } = {}) {
  const N = S.N, Q = stage.Q, C = createShared(N, Q.level !== 'low'), { scene, hemi, sun, update: light } = createScene(stage, N), land = createLand(scene, S, C, Q, edit, !!S.pits || (!old && !edit && (S.last || 8) > 7)), eye = createEye(N, land.heightAt), blocks = createBlocks(C, Q), houses = old ? createHouses(scene, C, Q) : null, bases = Object.fromEntries(Object.entries(UNITS).filter(([, u]) => u.base).map(([k, u]) => [k, u.base])), troops = createTroops(scene, C, bases), fx = createEffects(scene, C, land.heightAt, Q);
  const U = C.U, built = new Map(), dead = [], turn = new Map(), hue = S.players.map((p) => TEAM[(p.hue ?? p.id) % 8]), WILD = new THREE.Color('#8b7355'), known = new Uint8Array(N * N), goal = new Uint8Array(N * N), team = () => S.players[me]?.team ?? -1; let reveal = all, looking = false, lastLook = -99, ghost = null, now = 0, extras = []; const beasts = new Map();
  /** The ring under whoever is chosen: green for one's own, amber for friends, red for the others; for spectators in the colour of the player. */
  const circle = (p) => (looking ? (p < 0 ? [0.75, 0.62, 0.35] : [hue[p].r * 1.15 + 0.03, hue[p].g * 1.15 + 0.03, hue[p].b * 1.15 + 0.03]) : p === me ? [0.02, 0.42, 0.05] : S.players[p].team === team() ? [0.75, 0.42, 0.03] : [0.85, 0.05, 0.02]);
  const seen = (x, y) => reveal || goal[(Math.min(N - 1, Math.max(0, y)) | 0) * N + (Math.min(N - 1, Math.max(0, x)) | 0)] > 200;
  let wet = null; function look() {
    if (wet === null) { wet = S.terrain.some((t) => t === 4); if (wet) troops.ready('galley'); }
    if (old) for (const p of S.players) if (p.charter < 8 && p.charter < (S.last || 8)) bringAge(p.charter + 1, REALMS[p.realm].look, Q.level);
    if (reveal || S.players.some((p) => p.team === team() && p.alive && stat(S, p.id, 'eco').eyes)) { if (!reveal) known.fill(1); if (goal[0] !== 255 || goal[N * N - 1] !== 255 || goal[N * N >> 1] !== 255) goal.fill(255); } else {
      for (let i = 0; i < N * N; i++) goal[i] = known[i] ? 118 : 0; const mine = team();
      for (const e of S.ents) { if (S.players[e.p].team !== mine || e.hp <= 0) continue; const r = (e.unit || e.done ? stat(S, e.p, e.type).sight : 2) + (e.size || 0) / 2, x0 = Math.max(0, e.x - r | 0), x1 = Math.min(N - 1, e.x + r | 0), y0 = Math.max(0, e.y - r | 0), y1 = Math.min(N - 1, e.y + r | 0), q = r * r; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const dx = x + 0.5 - e.x, dy = y + 0.5 - e.y; if (dx * dx + dy * dy <= q) { goal[y * N + x] = 255; known[y * N + x] = 1; } } }
      for (const f of atom.flares) for (let y = Math.max(0, f.y - f.r | 0); y < Math.min(N, f.y + f.r); y++) for (let x = Math.max(0, f.x - f.r | 0); x < Math.min(N, f.x + f.r); x++) if (Math.hypot(x + 0.5 - f.x, y + 0.5 - f.y) < f.r) goal[y * N + x] = 255; // nobody misses such a light
    }
  }
  /** Carcasses and shoals are drawn like people, not like trees: they lie or leap. */
  function gather() { extras = []; for (let i = 0; i < N * N; i++) { const k = S.nodeK[i]; if (k === K.MEAT || k === K.FISH) { const x = i % N, y = (i - x) / N; if (reveal || known[i]) extras.push({ i, x: x + 0.5, y: y + 0.5, fish: k === K.FISH }); } } }
  function melt() { let moved = false; for (let i = 0; i < N * N; i++) { const d = goal[i] - C.seen[i]; if (d) { C.seen[i] += Math.abs(d) < 5 ? d : d * 0.3 | 0; moved = true; } } if (moved) C.veilTex.needsUpdate = true; }

  // ── the finished models of before, which only the editor's field of them still shows (src/ui/parade.js) ──
  /** Which model stands here: walls follow their neighbours, cottages differ from house to house and grow with the realm. */
  function shape(e) {
    if (e.as) return e.as; // chosen by hand, where all of them are shown (src/ui/parade.js)
    if (e.type === 'cottage') { const c = S.players[e.p].charter; if (c > 4) return e.id % 2 && exists(setsOf('', c)[0], 'cottage2') ? 'cottage2' : 'cottage'; return c > 2 && c < 5 && e.id % 4 ? 'cottage3' : e.id % 2 ? 'cottage2' : 'cottage'; } if (!BUILDINGS[e.type].wall) return e.type;
    const at = (dx, dy) => { const o = S.byId.get(S.at[(e.ty + dy) * N + e.tx + dx]); return !!o && !o.unit && (BUILDINGS[o.type].wall || o.type === 'tower'); }, x = at(-1, 0) + at(1, 0), y = at(0, -1) + at(0, 1); if (BUILDINGS[e.type].gate) return y > x ? e.type + 'turn' : e.type; return x === 2 && !y ? e.type + 'x' : y === 2 && !x ? e.type + 'z' : e.type;
  }
  const family = (p, type) => houses.family(type, REALMS[S.players[p].realm].look, S.players[p].charter);
  /** The ground around a building, and a way to the nearest one that stood before. Both follow the age. */
  function pave(e, b) {
    const D = BUILDINGS[e.type], age = b.age = S.players[e.p]?.charter || 1; land.tread(e.tx, e.ty, e.size, D.wall ? 0.6 : 1, e.type === 'field' ? 1 : age); if (D.wall || e.type === 'field') return;
    let to = null, least = 15; for (const [id, o] of built) { if (id >= e.id || o.e.p !== e.p || o.e.type === 'field') continue; const d = BUILDINGS[o.e.type]; if (d.wall || d.shore || d.afloat) continue; const l = Math.hypot(o.e.x - e.x, o.e.y - e.y); if (l < least) { least = l; to = o.e; } } if (to) land.path(e.x, e.y, to.x, to.y, age);
  }
  function house(e) {
    let b = built.get(e.id); if (b && S.tick - b.asked > 20) { b.asked = S.tick; if (b.age && b.age !== S.players[e.p].charter) pave(e, b); const as = shape(e), look = family(e.p, as); if (as !== b.as || look !== b.look || (houses.stand(as, look) || 'none') !== b.key) { if (as === b.as && look !== b.look && e.done && !BUILDINGS[e.type].wall && b.key !== 'none') fx.dust(e.x, e.y, e.size); drop(e.id); b = null; } } if (!b) { const as = shape(e), look = family(e.p, as), o = houses.make(e.type, look, hue[e.p], as), D = BUILDINGS[e.type], y = D.shore || D.afloat ? 0.12 : D.wall ? land.heightAt(e.x, e.y) : land.level(e.tx, e.ty, e.size); o.mesh.position.set(e.x, y, e.y); scene.add(o.mesh); b = { ...o, e, y, look, frame: null, asked: S.tick }; built.set(e.id, b); if (!D.shore && !D.afloat) pave(e, b); if (!e.done) { b.frame = houses.scaffold(e.type, o.tall); b.frame.position.copy(o.mesh.position); if (e.type !== 'field' && !BUILDINGS[e.type].wall) scene.add(b.frame); } }
    const d = b.mesh.userData, full = stat(S, e.p, e.type).hp; d.raised = e.done ? 1 : 0.1 + e.progress * 0.9; d.burnt = e.done && e.type !== 'field' ? Math.min(1, Math.max(0, 1.15 - e.hp / full * 1.5)) : 0; if (e.done && b.frame) { scene.remove(b.frame); b.frame = null; fx.dust(e.x, e.y, e.size); }
    if (e.done && !fx.fires.has(e.id)) fx.fires.set(e.id, { x: e.x, y: b.y, z: e.y, smoke: b.smoke, coal: /^(steam|iron)-/.test(b.key), fire: b.fire, size: e.size, tall: b.tall, body: b.mesh.geometry, burn: 0 }); const f = fx.fires.get(e.id); if (f) f.burn = d.burnt > 0.4 ? d.burnt : 0; return b;
  }
  // Buildings that come down: they shake, sink into their own dust, and leave a ruin that the grass takes back.
  const falls = [], ruins = [];
  function topple(e) {
    const b = built.get(e.id); if (!b) return; built.delete(e.id); fx.fires.delete(e.id); if (b.frame) scene.remove(b.frame); if (b.e.type === 'field' || !b.e.done) { scene.remove(b.mesh); fx.dust(b.e.x, b.e.y, b.e.size); return; }
    const size = b.e.size, wall = BUILDINGS[b.e.type].wall, tall = b.tall; falls.push({ mesh: b.mesh, at: now, y: b.y, tall, x: b.e.x, z: b.e.y, lean: [(e.id % 7 - 3) * 0.03, (e.id % 5 - 2) * 0.035] }); fx.crash(b.e.x, b.e.y, wall ? 0.8 : size, Math.min(tall, 4)); if (!wall || e.id % 2) { const o = houses.make(b.e.type, REALMS[S.players[b.e.p].realm].look, hue[b.e.p], 'ruin'), k = (size + (wall ? 0.35 : 0.1)) / 3; o.mesh.position.set(b.e.x, b.y - 0.9, b.e.y); o.mesh.scale.set(k, Math.min(1.25, 0.35 + k * 0.7), k); scene.add(o.mesh); ruins.push({ mesh: o.mesh, at: now, y: b.y, tx: b.e.tx, ty: b.e.ty, size }); }
  }
  function wreck() {
    for (let i = falls.length - 1; i >= 0; i--) { const f = falls[i], t = (now - f.at) / 1.25; if (t >= 1 || t < 0) { scene.remove(f.mesh); falls.splice(i, 1); continue; } const s = Math.min(1, t * 5) * 0.035; f.mesh.position.set(f.x + Math.sin(now * 61) * s, f.y - (f.tall + 0.3) * t * t, f.z + Math.cos(now * 53) * s); f.mesh.rotation.set(f.lean[0] * t * 3, 0, f.lean[1] * t * 3); }
    for (let i = ruins.length - 1; i >= 0; i--) { const r = ruins[i], t = now - r.at, taken = S.tick % 10 === 0 && covered(r); if ((t > 75 && !S.keep) || t < 0 || taken) { scene.remove(r.mesh); ruins.splice(i, 1); continue; } r.mesh.position.y = r.y - 0.9 * (1 - ramp(t, 0.45, 1.1)) - (S.keep ? 0 : 1.1 * ramp(t, 66, 75)); }
  }
  const covered = (r) => { for (let y = r.ty; y < r.ty + r.size; y++) for (let x = r.tx; x < r.tx + r.size; x++) if (S.at[y * N + x]) return true; return false; };
  const drop = (id) => { const b = built.get(id); if (!b) return; scene.remove(b.mesh); if (b.frame) scene.remove(b.frame); fx.fires.delete(id); built.delete(id); };

  const scenery = createScenery({ scene, S, C, Q, land, blocks, me, off: old }), { redo } = land; land.redo = (...r) => { redo.apply(land, r); scenery.redo(); }; if (!old) land.whenShaped(() => town.resettle());
  const town = createTown({ scene, S, C, Q, land, blocks, fx, built, me, along: scenery.street }), show = old ? house : town.show, away = old ? drop : town.drop, atom = createAtom({ scene, stage, S, C, Q, land, blocks, fx, eye, seen });

  // The Long Fire: a great fire in a ring of stones in the middle of the land.
  let pyre = 0; if (S.rule?.hold) {
    const c = N / 2, g = new THREE.Group(), ring = sheaf(), log = new THREE.MeshStandardMaterial({ color: '#4a3020', roughness: 0.9 }); pyre = land.heightAt(c, c); land.tread((c | 0) - 2, (c | 0) - 2, 4, 1);
    for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832 + (i * 5 % 3) * 0.04, r = 1.22 + (i * 7 % 4) * 0.03; ring.solid(boulder(0.25 + (i * 7 % 5) * 0.022, 50 + i, 1, 0.95).rotateY(i * 2.1).translate(Math.cos(a) * r, 0.09, Math.sin(a) * r), ['#a8a196', '#b9b2a5', '#9d968a'][i % 3], { low: 0.45 }); if (i % 2) ring.solid(boulder(0.11, 70 + i, 1, 0.8).translate(Math.cos(a + 0.2) * (r + 0.27), 0.02, Math.sin(a + 0.2) * (r + 0.27)), '#a39c90', { low: 0.5 }); } g.add(new THREE.Mesh(ring.done(), rockMaterial(C, Q)));
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.2832, l = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.1, 1.5, 6), log); l.position.set(Math.cos(a) * 0.4, 0.5, Math.sin(a) * 0.4); l.rotation.set(Math.sin(a) * -0.62, 0, Math.cos(a) * 0.62); g.add(l); }
    g.traverse((m) => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; } }); g.position.set(c, pyre, c); scene.add(g); fx.fires.set(-1, { x: c, y: pyre, z: c, smoke: [], fire: [[0, 0.25, 0, 4.2], [0.35, 0.1, 0.25, 2.6], [-0.35, 0.1, 0.2, 2.8], [0.1, 0.1, -0.4, 2.4]], size: 2, tall: 1, burn: 0 });
  }

  /** The highest ground under a wide ring, so that no hill swallows a part of it. */
  const crest = (x, y, r) => { let h = Math.max(-0.15, land.heightAt(x, y)); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; h = Math.max(h, land.heightAt(x + Math.cos(a) * r, y + Math.sin(a) * r)); } return h; };
  const view = {
    eye, scene, stage, scenery, land, C, fx, seen, houses, blocks, town, atom, U, known, sight: goal, /** For spectators: sees with the eyes of a player (and their friends), or everything (-1). */ through(p) { looking = true; me = p; reveal = p < 0; if (p >= 0) known.fill(1); look(); }, get reveal() { return reveal; }, set reveal(v) { reveal = v; look(); }, wasSeen: (x, y) => reveal || known[(y | 0) * N + (x | 0)] > 0,
    /** Shows what would be built here: { type, x, y, ok } or null. */
    plan(p) {
      if (!p) { if (ghost) { for (const g of ghost.list) g.userData.drop(); ghost = null; } return; } const spots = p.line || [[p.x, p.y, p.ok]], D = BUILDINGS[p.type]; if (ghost && (ghost.type !== p.type)) view.plan(null); ghost ||= { type: p.type, list: [] };
      // A wall that is still a wish already follows its neighbours, the wished ones and the real ones.
      const wish = D.wall ? new Set(spots.filter((q) => q[2]).map((q) => q[1] * N + q[0])) : null, stands = (x, y) => wish.has(y * N + x) || town.joins(x, y), as = ([x, y]) => (D.wall ? town.links(p.type, x, y, stands) : 0);
      spots.forEach((q, i) => { const m = as(q); if (ghost.list[i]?.userData.as === p.type + m) return; ghost.list[i]?.userData.drop(); scene.add(ghost.list[i] = town.ghost(p.type, m)); });
      ghost.list.forEach((g, i) => { g.visible = i < spots.length; if (!g.visible) return; const [x, y, ok] = spots[i], s = BUILDINGS[p.type].size; g.position.set(x + s / 2, town.floor(p.type, x, y), y + s / 2); if (D.shore) g.rotation.y = town.facing(p.type, x, y, s); g.userData.say(ok ? 1 : 2); });
    },
    /** What happened in the last step. */
    news(events) {
      for (const e of events) {
        if (e.k === 'die' || e.k === 'drown') { if (seen(e.x, e.y)) dead.push({ ...e, look: lookOf(e.type, S.players[e.p] ? stat(S, e.p, e.type).tier : 0, S.players[e.p]?.charter || 1, e.id), at: S.tick / TPS, yaw: turn.get(e.id)?.a || 0, c: hue[e.p] || WILD }); turn.delete(e.id); if (e.k === 'drown') fx.dust(e.x, e.y, 1); }
        else if (e.k === 'fall') { if (seen(e.x, e.y)) { (old ? topple : town.topple)(e); const d = Math.hypot(e.x - eye.at.x, e.y - eye.at.z); if (d < 20) eye.shake(0.12 * (e.size || 1)); } } else if (e.k === 'node') { land.nature.gone(e.i, S.tick / TPS); beasts.delete(e.i); } else if (e.k === 'meat') beasts.set(e.i, e.type); else if (e.k === 'mend') { if (seen(e.x, e.y)) fx.motes(e.x, e.y, [0.5, 2.0, 0.6], 7); } else if (e.k === 'preach') { if (seen(e.x, e.y)) fx.motes(e.x, e.y, [2.4, 2.0, 0.9], 5, 0.8, 0.3); } else if (e.k === 'won') { if (seen(e.x, e.y)) fx.motes(e.x, e.y, [2.8, 2.2, 0.8], 26, 0.2, 0.55); } else if (e.k === 'relic') { if (seen(e.x, e.y)) fx.motes(e.x, e.y, [3.0, 2.2, 0.5], 24, 0.4, e.home ? 1.4 : 0.4); } else if (e.k === 'miss') { if (seen(e.x, e.y)) fx.puff(e.x, land.heightAt(e.x, e.y) + 0.1, e.y, { vy: 0.25, life: 0.7, s0: 0.08, s1: 0.35, c: [0.62, 0.52, 0.40], thick: 0.5 }); } else if (e.k === 'found') { if (seen(e.x, e.y)) fx.motes(e.x, e.y, [2.2, 2.2, 2.0], 6, 0.3, 0.3); } else if (e.k === 'shoot') { const u = S.byId.get(e.id); if (u && FLASH[e.kind] && seen(u.x, u.y)) { const l = Math.hypot(u.dx, u.dy) || 1, big = u.unit ? (u.r > 0.4 ? 1.1 : 0.6) : 0.4; fx.muzzle(u.x, u.y, u.dx / l * big, u.dy / l * big, u.type === 'gunner' ? 0.62 : UNITS[u.type]?.air ? HIGH + 0.1 : u.unit ? (u.r > 0.4 ? 0.8 : 0.62) : 2.2, FLASH[e.kind]); if (u.r > 0.5 && e.kind === 'shell') { const d = Math.hypot(u.x - eye.at.x, u.y - eye.at.z); if (d < 12) eye.shake(0.03); } } } else if (e.k === 'clash') { if (seen(e.x, e.y)) fx.clash(e.x, e.y, e.stone); } else if (e.k === 'held') { if (seen(e.x, e.y)) town.knock(e.id); } else if (e.k === 'nuke') { atom.burst(e.x, e.y, e.r); lastLook = -99; } else if (e.k === 'land') { if (seen(e.x, e.y)) { const big = ['stone', 'mango', 'cannon', 'blast', 'shell', 'rocket', 'bomb'].includes(e.kind), g = S.terrain[(e.y | 0) * N + (e.x | 0)]; if ((g === T.RIVER || g === T.LAKE) && !S.frozen) fx.splash(e.x, e.y, big ? 2 : 1); else if (!FLASH[e.kind] || e.kind === 'cannon') fx.strike(e.x, e.y, big); if (e.kind === 'blast') { fx.crash(e.x, e.y, 1.1, 1.2); fx.blast(e.x, e.y, 1.6); } if (big && Math.hypot(e.x - eye.at.x, e.y - eye.at.z) < 14) eye.shake(0.1); } }
      }
    },
    /** How high a building is above its foot. Behind closed doors nothing is left of it but the doors. */
    tallOf: (id) => { const b = built.get(id); return !b ? 1 : b.t?.hole ? Math.max(0.2, b.tall * (1 - b.t.hole.s)) : b.tall; },
    /** Where a building is to be seen: { x, y } on the map, z = how high its foot is. One that flies is not over the place it belongs to. */
    spotOf(e) { const b = built.get(e.id), a = b?.t?.air, m = b?.mesh; return a && m ? { x: a.x, y: a.y, z: m.position.y + a.h, fly: a.h > 0.4 } : { x: e.x, y: e.y, z: b?.y ?? land.heightAt(e.x, e.y), fly: false }; },
    /** Those who were told to go somewhere look there at once, before their first step. */
    face(us, x, y) { const until = performance.now() + 320; for (const u of us) { const t = turn.get(u.id); if (t && Math.hypot(x - u.x, y - u.y) > 0.3) t.look = { a: Math.atan2(x - u.x, y - u.y), until }; } },
    /** Lights up one thing under the pointer (over) or one that was just ordered (aim): { x, y, r, square, c } and how strongly. */
    light(which, t, k = 0) { const at = U[which].value; if (!t || k <= 0) { at.w = 0; return; } at.set(t.x, t.y, t.square ? -t.r : t.r, k); U[which + 'C'].value.set(...t.c, t.foot ?? land.heightAt(t.x, t.y)); },
    /** chosen: set of ids; alpha: how far between two steps, 0..1; aims: rings on the ground { x, y, r, c } */
    draw(dt, alpha, chosen = new Set(), aims = null) {
      now = Math.max(0, (S.tick - 1 + alpha) / TPS); U.time.value = now; const year = yearAt(S.cal, S.tick), first = S.tick < S.cal.len[0] ? 1 : 0; const hot = ['south', 'desert', 'jungle'].includes(S.air) ? 0 : 1; U.snow.value = hot * Math.max(ramp(year, 2.82, 3.12) * (1 - ramp(year, 3.82, 4)), first ? 0 : 0.35 * (1 - ramp(year, 0, 0.12))); U.ice.value = hot * ramp(year, 2.92, 3.0) * (1 - ramp(year, 3.96, 4)); U.bloom.value = Math.max(ramp(year, 0.05, 0.3), first) * (1 - ramp(year, 0.75, 1.0)); U.autumn.value = (hot || 0.25) * ramp(year, 1.8, 2.35) * (1 - ramp(year, 3.7, 4)); U.bare.value = hot * Math.max(ramp(year, 2.45, 3.0) * (1 - ramp(year, 3.8, 4)), first ? 0 : 0.5 * (1 - ramp(year, 0, 0.2))); U.lush.value = 1 - ramp(year, 1.2, 2.2) + ramp(year, 3.8, 4); U.grow.value = year < 1 ? 0.36 + 0.22 * ramp(year, 0, 1) : year < 2 ? 0.58 + 0.42 * ramp(year, 1, 1.7) : year < 3 ? 1 - 0.25 * ramp(year, 2.5, 3) : 0.75 - 0.39 * ramp(year, 3, 3.3);
      if (S.tick - lastLook >= 5 || S.tick < lastLook) { lastLook = S.tick; look(); gather(); } melt(); eye.update(dt); C.yaw = eye.yaw; light(eye.at, eye.dist, year); U.sky.value.copy(hemi.color).multiplyScalar(hemi.intensity / Math.PI); U.sun.value.copy(sun.color).multiplyScalar(sun.intensity / Math.PI); town.tick(now); wreck(); town.wreck(); land.grass.update(eye.at.x, eye.at.z); fx.begin(); troops.begin(); const x0 = eye.at.x, z0 = eye.at.z, span = eye.dist * 1.25 + 6, zoomed = Math.max(0.7, eye.dist / 24);
      for (const e of S.ents) {
        if (!e.unit) { const mid = seen(e.x, e.y) || seen(e.tx, e.ty) || seen(e.tx + e.size - 0.1, e.ty + e.size - 0.1); if (!mid && !built.has(e.id)) continue; const b = mid ? show(e, alpha) : built.get(e.id), on = chosen.has(e.id), up = !!b.t?.air, at = up ? view.spotOf(e) : null, X = up ? at.x : e.x, Z = up ? at.y : e.y, foot = up ? crest(X, Z, e.size * 0.7) : b.y; if (on) fx.ring(X, foot + 0.05, Z, e.size * 0.70, circle(e.p)); if (mid) { const full = stat(S, e.p, e.type).hp; if (on || (e.hp < full * 0.98 && S.tick - (e.hitAt ?? -999) < 160) || !e.done) fx.bar(X, (up ? at.z : b.y) + view.tallOf(e.id) * 0.86 + 0.25, Z, e.done ? e.hp / full : e.progress, Math.min(1.8, 0.5 + e.size * 0.35) * zoomed ** 0.5, e.done ? [0.04, 0.46, 0.05] : [0.80, 0.42, 0.04]); } continue; }
        if (e.in) continue; const x = e.px + (e.x - e.px) * alpha, z = e.py + (e.y - e.py) * alpha; if (Math.abs(x - x0) > span || Math.abs(z - z0) > span || !seen(x, z)) continue; let y = e.sea ? -0.2 : Math.max(land.heightAt(x, z), U.ice.value > 0.5 ? -0.2 : -0.45); let t = turn.get(e.id), a = Math.atan2(e.dx, e.dy); if (t?.look) { if (performance.now() < t.look.until) a = t.look.a; else t.look = null; } if (!t) turn.set(e.id, t = { a }); let d = a - t.a; d -= Math.round(d / 6.28318) * 6.28318; t.a += d * Math.min(1, dt * (UNITS[e.type].air ? 5 : 15)); if (UNITS[e.type].air) { t.h ??= y; t.h += (Math.max(y, -0.2) - t.h) * Math.min(1, dt * 2.5); y = t.h + HIGH; }
        const st = stat(S, e.p, e.type); let pose = POSE.idle, start = e.actAt / TPS, speed = 1; if (e.act === 'walk') pose = POSE.walk; else if (e.act === 'work') pose = POSE.work; else if (e.act === 'hit') { speed = 1 / st.rate; if (shoots(UNITS[e.type].base || e.type, st.tier)) pose = POSE.shoot; else { pose = POSE.hit; start -= st.rate * 0.3; } } else if (['stonecaster', 'boltcart', 'mangonel'].includes(e.type)) { pose = POSE.shoot; start = -99; } const packs = UNITS[e.type].packs; if (packs && pose === POSE.shoot && e.act !== 'hit' && e.up > 0 && e.up < packs) start = now - 0.12 - 0.73 * Math.abs(2 * e.up / packs - 1); /* while it is set up the great arm goes up and is drawn down again */
        const age = S.players[e.p]?.charter || 1, look = lookOf(e.type, st.tier, age, e.id); let X = x, Z = z, face = t.a;
        if (UNITS[e.type].air) speed = 0; if (look === 'flyer') { // a biplane cannot stand still: it goes round in slow circles, all of a player's planes in step
          t.k = (t.k ?? 0) + ((pose === POSE.walk ? 0 : 1) - (t.k ?? 0)) * Math.min(1, dt * 1.5); const w = now * 0.8 + e.p; X += Math.cos(w) * 0.95 * t.k; Z += Math.sin(w) * 0.95 * t.k; let q = -w - t.a; q -= Math.round(q / 6.28318) * 6.28318; face += q * t.k; speed = 0.42 * t.k; }
        troops.add(look, X, y, Z, face, pose, start, (e.id * 0.61803) % 1, speed, hue[e.p] || WILD);
        if (e.cls === 'folk') { const o = e.order, tool = pose === POSE.work ? (o.k === 'gather' ? ['', 'axe', 'sickle', 'pick', 'pick', 'sickle', ''][S.nodeK[o.i]] || (o.farm ? 'hoe' : '') : o.k === 'farm' ? 'hoe' : o.k === 'build' ? 'hammer' : '') : '', load = e.load > 0.5 && pose !== POSE.work ? ['sack', 'logs', 'stones', 'gold'][e.loadRes] : ''; for (const q of [tool, load]) if (q) troops.add('gear.' + q, x, y, z, t.a, pose, start, (e.id * 0.61803) % 1, speed, WILD); } const on = chosen.has(e.id); const up = UNITS[e.type].air; if (on) fx.ring(x, up ? land.heightAt(x, z) : y, z, e.r * 1.25 + 0.10, circle(e.p)); if (on || S.tick - (e.hitAt ?? -999) < 90 || (e.cold && e.p === me && S.tick % 40 < 26)) fx.bar(X, y + (e.sea ? (e.type === 'fishboat' ? 1.7 : e.type === 'gunship' ? 3.3 : 2.7) : e.type === 'stonecaster' ? 2.6 : ['rider', 'heavy', 'mount', 'camel', 'raid'].includes(e.cls) ? 1.95 : ['armour', 'carrier', 'air'].includes(e.cls) ? 1.7 : e.cls === 'beast' ? 0.95 : e.r > 0.45 ? 1.75 : 1.35), Z, e.hp / st.hp, (e.sea || e.r > 0.45 ? 0.95 : 0.62) * zoomed ** 0.5, e.cold ? [0.10, 0.38, 0.95] : e.hp < st.hp * 0.35 ? [0.85, 0.06, 0.03] : [0.04, 0.46, 0.05]);
      }
      for (const o of extras) if (Math.abs(o.x - x0) < span && Math.abs(o.y - z0) < span) { const r = Math.abs(Math.sin(o.i * 12.9898) * 43758.5453) % 1; if (o.fish) troops.add('shoal', o.x, -0.2, o.y, r * 6.28, POSE.idle, 0, r, 1, WILD); else troops.add(beasts.get(o.i) || 'deer', o.x, land.heightAt(o.x, o.y), o.y, r * 6.28, POSE.lie, -99, r, 1, WILD); }
      for (const r of S.relics || []) { if (r.in || !seen(r.x, r.y)) continue; const u = r.by && S.byId.get(r.by); if (u) { const a = turn.get(u.id)?.a || 0, x = u.px + (u.x - u.px) * alpha, z = u.py + (u.y - u.py) * alpha; troops.add('relic', x + Math.sin(a) * 0.24, land.heightAt(x, z) + 0.36, z + Math.cos(a) * 0.24, a, POSE.idle, 0, 0, 1, WILD); } else troops.add('relic', r.x, land.heightAt(r.x, r.y), r.y, 0.78, POSE.idle, 0, 0, 1, WILD); }
      for (const [id, b] of built) if (!S.byId.has(id) && (seen(b.e.x, b.e.y) || b.e.p === me)) away(id); for (let i = dead.length - 1; i >= 0; i--) { const d = dead[i], t = now - d.at; if (t > 6) { dead.splice(i, 1); continue; } const D = UNITS[d.type]; if (D?.engine && !d.boom && t > (D.air ? 1.05 : 0.12) && t < 3) { d.boom = true; fx.blast(d.x, d.y, D.air || D.pop > 1 ? 1.25 : 0.9); } if (D?.air && t > 1.15) continue; if (D?.engine && !D.air && t < 5 && Math.random() < dt * 14) fx.puff(d.x + (Math.random() - 0.5) * 0.4, land.heightAt(d.x, d.y) + 0.45, d.y + (Math.random() - 0.5) * 0.4, { vy: 0.8, life: 3, s0: 0.2, s1: 1.1, c: [0.10, 0.095, 0.09], thick: 0.8 }); troops.add(d.look || d.type, d.x, D?.air ? land.heightAt(d.x, d.y) + HIGH : D?.sea ? -0.2 : land.heightAt(d.x, d.y), d.y, d.yaw, POSE.die, d.at, (d.id * 0.61803) % 1, 1, d.c); }
      town.move(); atom.draw(dt, alpha); if (aims) for (const a of aims) fx.ring(a.x, (a.r > 1 ? crest(a.x, a.y, a.r) : land.heightAt(a.x, a.y)) + 0.05, a.y, a.r, a.c); if (pyre) { const h = S.holder ?? -1, p = h >= 0 ? S.players.find((q) => q.team === h) : null, c = p ? hue[p.id] : null; fx.ring(N / 2, pyre + 0.06, N / 2, 5.48, c ? [c.r * 1.4, c.g * 1.4, c.b * 1.4] : h === -2 ? [0.85, 0.1, 0.04] : [0.7, 0.55, 0.3]); } troops.end(); fx.shots(S.shots, S.tick - 1 + alpha, seen, (id, type) => { const o = S.byId.get(id), k = type || o?.type; if (UNITS[k]?.air) return HIGH - 0.4; if (type || !o?.sky) return 0; const q = view.spotOf(o); return q.fly ? q.z - land.heightAt(q.x, q.y) + 0.9 : 0; }); land.nature.update(now, eye.dist); scenery.update(now, eye, U.snow.value < 0.1 && U.bare.value < 0.3); fx.update(dt, eye.camera, eye.at, U.snow.value > 0.6 ? 1 : 0); stage.renderer.render(scene, eye.camera);
    },
    /** Gives back everything only this match needed: shapes, places, the shadow picture and the pictures of the map. A tablet has little to spare. */
    dispose() { view.plan(null); atom.dispose(); scenery.dispose(); if (!old) town.dispose(); scene.traverse((o) => { o.geometry?.dispose?.(); for (const m of [o.material].flat()) m?.dispose?.(); o.dispose?.(); }); land.dispose(); C.veilTex.dispose(); },
  };
  stage.onsize = (w, h) => eye.resize(w, h); eye.resize(...stage.size); const s = S.starts[me] || { x: N / 2, y: N / 2 }; eye.jump(s.x, s.y + 1.5, 22); look(); C.seen.set(goal); C.veilTex.needsUpdate = true; return view;
}
