// The match. step(S, commands) moves it on by one twentieth of a second. The same commands give the same match on every device:
// only + - * / and square roots, chance from S.rng, and everything is visited in a fixed order.
import { seated } from './seats.js';
import { UNITS, BUILDINGS, TECHS, REALMS, CHARTERS, TPS, WARN, FIELD_YIELD, START, MAX_POP, ECO, RATE, NODE_RES, NODE_RATE, PROOF, versus } from './data.js';
import { makeRng } from './rng.js';
import { generate, sizeFor, readLand, T, K, clearMiddle, clearSpot, WARM, abyss } from './map.js';
import { MODES, calendar } from './modes.js';
import { read as readRules, rulesOf, settle, open as openRules, own as ownRules, press, row, reply, barred, reshape, mark, appear, erect } from './own.js';
import { createPaths } from './path.js';
import { think, site } from './ai.js';
import { inAge } from './later.js';
import { fate, still } from './tale.js';
import { lineOf, works, safe, DOORS, selfCare, politics, decree, turn, legacy, ready, begin, raze, die, heaven, SIX, LINES } from './state.js';
import { RAIL, pieceOn, trains, broken, isTrack } from './rail.js';
import { closes } from './nature.js';
import { temperOf } from './temper.js';
import { openBooks, deal, credit, feeFor, workOf, health, marketRate, partners } from './credit.js';
import { tools } from './script.js';
import { falls, fall, annals, record } from './fall.js';

const CELL = 4;
/** Years all relics have to rest under one roof (or among friends) for the win. */
export const BLESSED = 2;
const MOUNTED = { rider: 1, heavy: 1, mount: 1, camel: 1, raid: 1 }, SHOOTER = { bow: 1, skirm: 1, gun: 1, mount: 1, folk: 1, rifle: 1, grenade: 1, sharp: 1 }, ABOARD = { foot: 1, guard: 1, bow: 1, skirm: 1, gun: 1, rifle: 1, grenade: 1, sharp: 1, friar: 1, folk: 1 }, THROWS = { stone: 1, mango: 1, cannon: 1, howitzer: 1 }, CIVIL = { folk: 1, beast: 1, cart: 1, boat: 1, friar: 1, crown: 1 };
export const isUnit = (e) => e.unit, soldier = (e) => e.unit && !CIVIL[e.cls];
/** Whose ground somebody may walk on: a side's own (its gates open), the water for ships, and the whole sky for what flies. */
const side = (S, u) => (u.sea ? 50 : u.air ? 60 : S.players[u.p].team), medium = (d, team) => (d.sea ? 50 : d.air ? 60 : team);
/** What a torpedo can run up to: ships, and what stands in the water. */
const afloat = (t) => t.sea || !!BUILDINGS[t.type]?.shore || !!BUILDINGS[t.type]?.afloat;
/** Swords and spears do not reach what flies, and neither do bombs; a submarine only reaches what floats. */
const reaches = (st, t) => (st.dives ? !t.air && afloat(t) : !t.air || (!st.bombs && (st.range || 0) >= 2));
/** How far something shoots at a target. A bomb falls straight down, whatever its owner has studied. */
const arm = (st) => (st.bombs ? 0.6 : st.range || 0);
/** Who can be told to fire at a piece of bare ground. */
export const lobs = (u) => !!THROWS[u.cls] || u.cls === 'bolt' || (u.cls === 'capital' && !u.air) || !!UNITS[u.type]?.bombs;
/** A submarine under the water is only there for its own side, for whoever hears it, and for those who only watch (p < 0). */
export const hidden = (S, e, p) => !!e.under && p >= 0 && S.players[p].team !== S.players[e.p].team && !((e.heard >> S.players[p].team) & 1);
/** What flies out of a weapon, and how the fight counts it. */
export const firesOf = (st) => (st.fires ? st.fires[Math.min(st.fires.length - 1, st.tier || 0)] : st.shot || st.cls);
const hits = (st) => (st.shots ? st.shots[Math.min(st.shots.length - 1, st.tier || 0)] : st.shot || st.cls), FLIGHT = { stone: 7, mango: 7, bomb: 8, cannon: 18, gun: 18, shell: 20, rocket: 13, plasma: 20, bullet: 32, beam: 70, torpedo: 6.5 }, FALL = 17 /* steps a bomb takes to come down */, REARM = 8 * TPS;

/** map: a kind of land, or a land made in the editor (land). mode: a kind of game, or own: a game type somebody made (own.js). spots: 'teams' (allies begin next to each other) or 'random'. truce: for so many seconds nobody can attack, whatever the kind of game says. */
export function createSim({ seed = 1, size, map = 'twinbanks', mode = 'conquest', land = null, winter = null, limit = MAX_POP, cheats = false, age = 1, last = 8, truce = 0, tale = null, spots = 'teams', own: type = null, players }) {
  const made = land ? readLand(land) : null; if (made?.error) throw new Error(made.error); let rule = MODES[mode] || MODES.conquest; if (type) { const r = readRules(type), bad = r.faults.find((f) => f.bad); if (bad) throw new Error(`${bad.at}: ${bad.text}`); rule = rulesOf(r.doc); mode = 'own'; const s = r.doc.start || {}; age = Math.max(age, s.age || 1); if (s.last) last = Math.max(age, Math.min(last, s.last)); if (s.together) players = players.map((p) => ({ ...p, team: 0 })); }
  const N = made ? made.land.N : typeof size === 'number' ? size : sizeFor(players.length, size), sides = players.map((p, i) => p.team ?? i), M = made ? (tale ? made.land : reseat(made.land, sides, spots, seed)) : generate(N, players.length, seed, map, sides, spots), G = Math.ceil(N / CELL); if (rule.hold) clearMiddle({ ...M, N }); if (rule.own) settle(rule, { ...M, N }, seed, clearSpot);
  const S = {
    ...M, N, seed, map: made ? '' : map, tick: 0, rng: makeRng(seed ^ 0x5bd1e995), mode, rule, cal: rule.own ? calendar(rule) : calendar(mode), hold: {}, truce: !!rule.truce, harsh: !WARM.includes(M.air) && (winter ? winter === 'harsh' : !!rule.harsh), winter: WARM.includes(M.air) || winter === 'none' ? 'none' : winter === 'gentle' ? 'gentle' : 'full', /* none: nothing gets cold here; gentle: a little frost, no snow; full: snow and ice to look at, and the rest when it is harsh */ limit: [75, 100, 150, 200].includes(limit) ? limit : MAX_POP, solid: new Uint8Array(N * N), at: new Int32Array(N * N), ents: [], byId: new Map(), nextId: 1, shots: [], lines: [] /* railways that run */, ver: 0, loose: 0, /* ver: something closed or opened a way; loose: a tree was felled or a house fell */ frozen: false, season: 0, year: 1,
    events: [], over: null, cheats: !!cheats, last: Math.max(rule.own ? 1 : 4, Math.min(CHARTERS.length - 1, last | 0 || 8)), hush: false, defcon: 0, nukes: [], poison: [], tale: tale ? { ...tale, only: tale.only || null } : null, G, grid: Array.from({ length: G * G }, () => []), reach: 0,
    players: players.map((p, i) => ({ id: i, name: p.name || 'Player ' + (i + 1), realm: REALMS[p.realm] ? p.realm : 'aldermark', team: p.team ?? i, ai: p.ai || null, bot: !!p.ai, ...(p.ai ? { temper: temperOf(p.temper, seed, i) } : {}), afk: 0 /* 1: away, and everything stands still; 2: away, and a computer plays */, line: LINES[p.line] ? p.line : lineOf(p.realm), chose: !!LINES[p.line], revolt: 0, next: '', turned: 0, nukes: 0, res: (rule.start || START).slice(), charter: Math.max(rule.charter || 1, Math.min(CHARTERS.length - 1, age | 0)), techs: {}, stats: {}, has: {}, pop: 0, cap: 0, alive: true, mind: null, tally: { killed: 0, lost: 0, gathered: 0, razed: 0 } })),
  };
  if (rule.own) { openRules(S); if (rule.own.start?.season) { S.season = ['spring', 'summer', 'autumn', 'winter'].indexOf(rule.own.start.season); S.cal = still(S.season); S.frozen = S.harsh && S.season === 3; } }
  S.peace = 0; /* the step at which the truce of the table ends */ if (truce > 0 && !S.tale) { S.truce = true; S.peace = Math.min(3600, truce | 0) * TPS; if (S.own) S.own.calm = 0; }
  if (S.tale) { S.cal = still(S.tale.season || 0); S.season = S.tale.season || 0; S.harsh = false; for (const [i, p] of players.entries()) { if (p.age) S.players[i].charter = p.age; if (p.res) S.players[i].res = p.res.slice(); if (p.hue != null) S.players[i].hue = p.hue; } }
  if (age > 1) for (const p of S.players) for (let r = 0; r < 8; r++) for (const t of Object.keys(TECHS)) if ((TECHS[t].charter || 9) < p.charter && t !== 'charter' && !why(S, p.id, t)) p.techs[t] = true;      // whoever starts later knows what was learned before
  // Animals nobody has found yet belong to the wild: a seat that never plays and is never counted.
  S.players[-1] = { id: -1, name: 'The wild', realm: 'aldermark', team: 98, ai: null, line: 'ws', revolt: 0, res: [0, 0, 0, 0], charter: 1, techs: {}, stats: {}, has: {}, pop: 0, cap: 0, folk: 0, halls: 0, alive: true, tally: { killed: 0, lost: 0, gathered: 0, razed: 0 } };
  S.relics = []; S.crown = !!rule.crown; S.paths = createPaths(S); if (rule.credit) openBooks(S); S.annals = S.tale ? null : annals(S);
  // What stands on the land from the beginning: walls and castles of some lands, and whatever was placed in the map editor.
  const put = S.placed || []; for (const e of put) for (const k of closes(e, S.N)) if (!S.nodeK[k]) S.solid[k] = 1; // rock that was set down by hand
  for (const e of put) if (e.t === 'relic') S.relics.push({ id: S.relics.length + 1, x: Math.floor(e.x) + 0.5, y: Math.floor(e.y) + 0.5, by: 0, in: 0 }); else if (e.p < S.players.length && Object.hasOwn(BUILDINGS, e.t) && e.p >= 0) { const x = Math.floor(e.x), y = Math.floor(e.y); if (canPlace(S, e.p, e.t, x, y)) { const b = addBuilding(S, e.p, e.t, x, y, true); if (e.g) b.tag = e.g; } }
  for (const b of S.built || []) if (canPlace(S, b.p, b.type, b.x, b.y)) addBuilding(S, b.p, b.type, b.x, b.y, true); const ready = (p) => S.bare && put.some((e) => e.p === p && (e.t === 'hall' || UNITS[e.t]?.cls === 'folk'));
  for (const p of S.players) if (S.wander) { // nobody has a home yet: a few villagers here and there, and the timber for the first hall
    const s = S.starts[p.id], far = [[-5, 5], [6, 4], [4, -4], [-6, -3], [0, 7], [8, -1]]; p.res[1] += 340; p.res[2] += 60; for (let i = 0; i < (rule.folk || 4); i++) { const [a, b] = far[i % 6]; addUnit(S, p.id, 'settler', s.x + a + (i / 6 | 0) * 0.7, s.y + b); } addUnit(S, p.id, p.charter > 5 ? 'rover' : p.charter > 4 ? 'raider' : 'outrider', s.x + 1, s.y + 1); if (S.crown) addUnit(S, p.id, 'regent', s.x, s.y);
  } else if (!S.tale && !ready(p.id)) {
    const s = S.starts[p.id], none = rule.own?.start?.hall === false; if (none) { for (let y = s.y - 2; y < s.y + 2; y++) for (let x = s.x - 2; x < s.x + 2; x++) S.nodeK[y * N + x] = 0; } else if (!S.ents.some((e) => e.p === p.id && e.type === 'hall')) { for (let y = s.y - 2; y < s.y + 2; y++) for (let x = s.x - 2; x < s.x + 2; x++) { S.nodeK[y * N + x] = 0; } addBuilding(S, p.id, 'hall', s.x - 2, s.y - 2, true); }
    for (let i = 0; i < (rule.own ? rule.folk : rule.folk || 4); i++) addUnit(S, p.id, 'settler', s.x - 1.5 + i % 4, s.y + 3.2 + (i >> 2) * 0.7); if (!rule.own?.start?.units) addUnit(S, p.id, p.charter > 5 ? 'rover' : p.charter > 4 ? 'raider' : 'outrider', s.x + 3.4, s.y + 0.5); if (S.crown) addUnit(S, p.id, 'regent', s.x + 3.4, s.y + 1.6);
  }
  for (const e of put) if (Object.hasOwn(UNITS, e.t) && e.p < S.players.length) { const u = UNITS[e.t], air = !!u.air, x = Math.min(N - 0.5, Math.max(0.5, e.x)), y = Math.min(N - 0.5, Math.max(0.5, e.y)); if (air || S.paths.open(x | 0, y | 0, u.sea ? 50 : 98)) { const m = addUnit(S, u.cls === 'beast' && e.t !== 'sheep' ? -1 : e.p, e.t, x, y); if (e.g) m.tag = e.g; } }
  if (!S.bare) stock(S); count(S); if (S.own) { gifts(S); count(S); } return S;
}

/** What a game type puts beside every Town Center before the first day. */
function gifts(S) {
  const s = S.rule.own.start || {}; for (const P of S.players) { const at = S.starts[P.id]; if (!at) continue; for (const h of s.houses || []) for (let i = 0; i < h.n; i++) erect(S, P, h.of, { x: at.x, y: at.y + 6 }, HANDS); for (const u of s.units || []) appear(S, P, u.of === 'unique' ? 'own_' + P.realm : u.of, u.n, { x: at.x + 2.5, y: at.y + 5 }, HANDS); } S.events.length = 0;
}
/** A land made by hand gives its places to the players: whatever its maker put down for a place goes with it. */
function reseat(L, sides, spots, seed) { const l = seated(L.starts, sides.length, sides, spots, seed), at = L.starts; if (l.every((v, i) => v === i)) return L; return { ...L, starts: l.map((i) => at[i]), placed: L.placed.map((e) => (e.p >= 0 && e.p < l.length ? { ...e, p: l.indexOf(e.p) } : e)) }; }
/** Sheep by every hall, more of them out in the land, deer, boars, and the relics. Everybody finds as much at the same distance. */
function stock(S) {
  const rng = makeRng(S.seed ^ 0x2f6b31), N = S.N, own = S.rule.own?.start || {}, free = (x, y) => S.paths.open(x | 0, y | 0, 98), from = (x, y) => { let q = 1e9; for (const s of S.starts) q = Math.min(q, (s.x - x) * (s.x - x) + (s.y - y) * (s.y - y)); return Math.sqrt(q); };
  const put = (type, x, y, p = -1) => { if (own.animals === false) return null; for (let r = 0; r < 4; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.max(Math.abs(i), Math.abs(j)) === r && x + i > 1 && y + j > 1 && x + i < N - 1 && y + j < N - 1 && free(x + i, y + j)) return addUnit(S, p, type, x + i, y + j); return null; };
  for (const p of S.players) { const s = S.starts[p.id]; if (!s) continue; for (let i = 0; i < 4; i++) put('sheep', s.x - 3.5 + (i & 1) * 0.8, s.y + 0.5 + (i >> 1) * 0.8, p.id); const ex = s.x < N / 2 ? 1 : -1, ey = s.y < N / 2 ? 1 : -1; put('boar', s.x + ex * 13.5, s.y - ey * 10.5); put('boar', s.x - ex * 9.5, s.y + ey * 12.5); for (let i = 0; i < 4; i++) put('deer', s.x + ex * (16 + (i & 1)), s.y + ey * (9 + (i >> 1))); }
  const spots = (many, gap, tries, f) => { const at = []; for (let t = 0; t < tries && at.length < many; t++) { const x = 4.5 + rng.int(N - 9), y = 4.5 + rng.int(N - 9); if (!free(x, y) || from(x, y) < gap || at.some((q) => (q[0] - x) * (q[0] - x) + (q[1] - y) * (q[1] - y) < 90)) continue; at.push([x, y]); f(x, y); } };
  spots(S.players.length * 2 + 2, 17, 400, (x, y) => { put('sheep', x, y); put('sheep', x + 0.8, y); }); spots(S.players.length + 1, 22, 300, (x, y) => { for (let i = 0; i < 3; i++) put('deer', x + i * 0.9, y); });
  if (own.relics === false) return; const D = S.starts[0] && !S.built?.length && S.paths.field(98, S.starts[0].x, S.starts[0].y + 3, 1, 1); spots(3 + (S.players.length >> 1), Math.min(20, N * 0.2), 900, (x, y) => { if (D && D[(y | 0) * N + (x | 0)] >= 1e9) return; S.relics.push({ id: S.relics.length + 1, x, y, by: 0, in: 0 }); });
}

// ── numbers after realm and studies ─────────────────────────────────────────────────────────────
const change = (st, mods, id, cls) => { for (const m of mods) if (m.on === 'all' || m.on === id || m.on === cls || (m.on === 'own' && UNITS[id]?.ownOf)) st[m.key] = (st[m.key] ?? (m.key.startsWith('cost_') ? 1 : 0)) * m.mul + m.add; };
/** What the ages after the fourth make of a castle: how many times sturdier, and how much more its guns do, its armour stops and its reach is. */
const AGED = [[1, 0, 0, 0], [1.1, 2, 1, 0], [1.2, 4, 2, 0.5], [1.35, 7, 4, 1], [1.55, 11, 6, 1]];
export function stat(S, p, type) {
  const P = S.players[p], had = P.stats[type]; if (had && (!had.aged || had.tier === Math.max(0, P.charter - 4))) return had;
  const base = type === 'eco' ? ECO : UNITS[type] || BUILDINGS[type], st = { ...base }, cls = type === 'eco' ? 'eco' : base.cls;
  change(st, REALMS[P.realm].mods, type, cls); for (const t of Object.keys(TECHS)) if (P.techs[t]) change(st, (t === 'lore' ? REALMS[P.realm].lore : TECHS[t]).mods || [], type, cls);
  if (type === 'eco' && S.rule.brisk) for (const k of ['grain', 'timber', 'stone', 'silver', 'build', 'study', 'train', 'settler']) st[k] *= S.rule.brisk;
  if (S.own) reshape(S, p, type, st);
  if (st.aged) { const t = Math.min(4, Math.max(0, P.charter - 4)), [h, a, w, r] = AGED[t]; st.tier = t; st.hp *= h; st.atk += a; st.melee += w; st.pierce += w; st.range += r; }
  if (st.min && BUILDINGS[type] && stat(S, p, 'eco').pits) st.min = 0; if (st.hp) st.hp = Math.round(st.hp); return (P.stats[type] = st);
}
/** What a unit or a building is called after its improvements. */
export const nameOf = (S, p, type) => { const d = UNITS[type] || BUILDINGS[type]; return d.names && p >= 0 ? d.names[Math.min(d.names.length - 1, stat(S, p, type).tier || 0)] : p >= 0 ? inAge(d, S.players[p].charter, S.players[p].line) : d.name; };
export const ownUnit = (S, p) => 'own_' + S.players[p].realm;
export function costOf(S, p, id) {
  const e = stat(S, p, 'eco'); if (id === 'charter') { const c = CHARTERS[S.players[p].charter + 1]; return c ? c.cost.map((v) => Math.round(v * (e.cost_charter ?? 1))) : null; }
  const d = UNITS[id] || BUILDINGS[id] || TECHS[id]; let k = costMod(S, p, id); if (d.engine) k *= costMod(S, p, 'engine'); if (d.cls === 'foot' || d.cls === 'guard' || d.cls === 'rifle' || d.cls === 'grenade') k *= costMod(S, p, 'foot'); if (d.sea) k *= costMod(S, p, 'ship'); if (S.own && !TECHS[id]) k *= stat(S, p, id).dear ?? 1; return d.cost.map((v) => Math.round(v * k));
}
/** Seconds to train or to build something: only game types that players make change it. */
export const timeOf = (S, p, id) => (UNITS[id] || BUILDINGS[id]).time * (S.own ? stat(S, p, id).slow ?? 1 : 1);
const costMod = (S, p, id) => stat(S, p, 'eco')['cost_' + id] ?? 1;
export const canPay = (P, c) => c.every((v, i) => P.res[i] >= v);
export const pay = (P, c, sign = -1) => c.forEach((v, i) => { P.res[i] += sign * v; });
export function allowed(S, p, id) {
  return !why(S, p, id);
}
const WEIGHT = { keep: 2, plant: 2, airfield: 2, lab: 2 };
/** How much of the proof for the next age stands: two different buildings of the present one; a castle and the great works count for two. */
export const proof = (S, p) => { const P = S.players[p]; let n = 0; for (const t of PROOF[P.charter] || []) if (P.has[t]) n += WEIGHT[t] || 1; return n; };
/** What still stands in the way of something: null when nothing does. never = this realm or this match does not have it at all. */
export function why(S, p, id) {
  const P = S.players[p]; if (S.tale?.only && p === 0 && !S.tale.only.includes(id)) return { never: true }; if (S.own && barred(S, p, id)) return { never: true }; if (id === 'charter') return P.charter >= S.last || !CHARTERS[P.charter + 1] ? { never: true } : P.advancing ? { busy: true } : proof(S, p) < 2 ? { proof: 2 - proof(S, p) } : null;
  const d = UNITS[id] || BUILDINGS[id] || TECHS[id]; if (!d || (d.only && !d.only.includes(P.realm)) || (d.ownOf && d.ownOf !== P.realm) || (d.harsh && !S.harsh) || d.cls === 'beast' || d.cls === 'crown' || d.hero || (d.charter || 1) > S.last || P.charter > (d.until ?? UNITS[d.unit]?.until ?? 99) || (id === 'elite' && P.charter > 4)) return { never: true };
  if ((d.charter || 1) > P.charter && !(id === 'hall' && !P.halls)) return { charter: d.charter }; /* whoever has no Town Center may raise one in any age */ if (TECHS[id]) { if (P.techs[id]) return { done: true }; if (P['doing_' + id]) return { busy: true }; return d.needs && !P.techs[d.needs] ? { needs: d.needs } : null; }
  if (d.after && !P.has[d.after]) return { after: d.after }; return d.tech && !P.techs[d.tech] ? { needs: d.tech } : null;
}

// ── things on the map ───────────────────────────────────────────────────────────────────────────
export function addUnit(S, p, type, x, y) {
  const st = stat(S, p, type), e = { id: S.nextId++, unit: true, p, type, cls: st.cls, x, y, px: x, py: y, dx: 0, dy: 1, hp: st.hp, cd: 0, order: { k: 'idle' }, queue: [], load: 0, loadRes: 0, act: 'idle', actAt: S.tick, stuck: 0, r: st.radius, hold: false, stance: 0, way: null, wayAt: 0, sea: !!st.sea, air: !!st.air, in: 0, guests: st.room ? [] : null, relic: 0, faith: 1, up: 0 };
  S.ents.push(e); S.byId.set(e.id, e); return e;
}
export function addBuilding(S, p, type, x, y, done = false) {
  const st = stat(S, p, type), n = st.size, e = { id: S.nextId++, unit: false, p, type, cls: st.cls, tx: x, ty: y, size: n, x: x + n / 2, y: y + n / 2, hp: done ? st.hp : Math.max(1, st.hp * 0.08), done, progress: done ? 1 : 0, queue: [], cd: 0, rally: null, worker: 0, hands: 0, lit: 0, guests: st.room ? [] : null, relics: 0, sky: 0, air: false, to: null, hid: 0, armed: '', era: st.aged ? st.tier : 0, left: type === 'field' ? stat(S, p, 'eco').harvest : type === 'fishtrap' ? TRAP : 0 };
  S.ents.push(e); S.byId.set(e.id, e); for (let j = y; j < y + n; j++) for (let i = x; i < x + n; i++) { const k = j * S.N + i; S.at[k] = e.id; if (!st.flat) S.solid[k] = st.gate ? 2 + S.players[p].team : 1; }
  if (!st.flat) S.ver++; return e;
}
/** Food in a new fish trap. */
const TRAP = 520;
/** but = a building that does not count, because it is the one that moves. */
export function canPlace(S, p, type, x, y, but = 0) {
  const n = BUILDINGS[type].size; if (BUILDINGS[type].gate) { const w = S.byId.get(S.at[y * S.N + x]); if (w && w.type === (type === 'gate' ? 'wall' : 'palisade') && w.p === p && w.hp > 0) return true; } if (x < 1 || y < 1 || x + n >= S.N || y + n >= S.N) return false; if (BUILDINGS[type].track) return pieceOn(S, x, y) === type;
  const shore = BUILDINGS[type].shore; let wet = 0; for (let j = y; j < y + n; j++) for (let i = x; i < x + n; i++) { const k = j * S.N + i, t = S.terrain[k]; if ((S.at[k] && S.at[k] !== but) || S.nodeK[k] || (S.solid[k] && !S.at[k])) return false; if (BUILDINGS[type].afloat) { if (!S.paths.open(i, j, 50) || t === T.REEDS || t === T.DEEP) return false; } else if (t === T.RIVER || abyss(t)) { if (!shore) return false; wet++; } else if (t !== T.GRASS && t !== T.MEADOW && t !== T.SAND) return false; } if (shore && (wet < 3 || wet > n * n - 2 || !shoreSpot(S, x + n / 2, y + n / 2, 3))) return false;
  if (!BUILDINGS[type].flat) for (const e of near(S, x + n / 2, y + n / 2, n)) if (e.unit && !e.air && S.players[e.p].team !== S.players[p].team && e.x > x - 0.2 && e.y > y - 0.2 && e.x < x + n + 0.2 && e.y < y + n + 0.2) return false;
  return true;
}
/** Track is laid from several places at once: every villager gets a stretch of it. */
function lay(S, c, us, spots) {
  const P = S.players[c.p], made = []; for (const q of spots) { if (!Array.isArray(q)) continue; const [x, y] = q; if (!Number.isInteger(x) || !Number.isInteger(y)) continue; const type = pieceOn(S, x, y); if (!type) continue; const cost = costOf(S, c.p, type); if (!canPay(P, cost)) continue; pay(P, cost); if (S.nodeK[y * S.N + x]) raze(S, x + 0.5, y + 0.5, 0.4); made.push(addBuilding(S, c.p, type, x, y).id); }
  if (!made.length) return false; us.forEach((u, i) => { const at = Math.floor(i * made.length / us.length), all = [...made.slice(at), ...made.slice(0, at)].map((b) => ({ k: 'build', b })); if (!c.add) { u.queue.length = 0; u.order = all.shift(); u.way = null; u.stuck = 0; } u.queue.push(...all.slice(0, Math.max(0, 64 - u.queue.length))); }); return true;
}
/** The nearest open water around a point. */
export function shoreSpot(S, x, y, r) { let best = null, bd = 1e9; for (let j = Math.floor(y - r); j <= y + r; j++) for (let i = Math.floor(x - r); i <= x + r; i++) { if (!S.paths.open(i, j, 50)) continue; const dx = i + 0.5 - x, dy = j + 0.5 - y, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = [i, j]; } } return best; }

// ── shelter: people inside buildings, ships and rams ────────────────────────────────────────────────
export const roomIn = (S, b) => (b.guests && (b.unit || b.done) ? stat(S, b.p, b.type).room - b.guests.length : 0);
export function mayEnter(S, u, b) {
  if (!b.guests || b.hp <= 0 || u === b || u.sea || u.in || u.cls === 'beast' || S.players[u.p].team !== S.players[b.p].team || (!b.unit && (!b.done || !works(b)))) return false; const d = (b.unit ? UNITS : BUILDINGS)[b.type];
  if (d.onlyFriars) return u.cls === 'friar'; if (u.air || d.onlyAir) return !!u.air && !!d.onlyAir; if (b.cls === 'carrier') return !!ABOARD[u.cls]; return b.cls === 'ram' ? u.cls === 'foot' || u.cls === 'guard' : b.sea ? true : !UNITS[u.type].engine && u.cls !== 'cart' && (b.type === 'keep' || !MOUNTED[u.cls]);
}
function goIn(S, u, b) { if (!mayEnter(S, u, b) || roomIn(S, b) < 1) return false; b.guests.push(u.id); u.in = b.id; u.x = u.px = b.x; u.y = u.py = b.y; u.order = { k: 'idle' }; u.queue.length = 0; u.way = null; u.stuck = 0; act(S, u, 'idle'); return true; }
/** Lets people out where there is room to stand. Without ground to stand on (a ship at sea) they stay aboard. */
export function goOut(S, b, who = null) {
  const at = b.unit ? { x: b.x, y: b.y, tx: Math.floor(b.x), ty: Math.floor(b.y), size: 1, rally: null } : b; let n = 0;
  for (const id of b.guests.slice()) { if (who && !who.includes(id)) continue; const u = S.byId.get(id); if (!u) { b.guests.splice(b.guests.indexOf(id), 1); continue; } const s = doorway(S, at, medium(u, S.players[u.p].team), true); if (!s) break; b.guests.splice(b.guests.indexOf(id), 1); u.in = 0; u.x = u.px = s[0] + (n % 3 - 1) * 0.2; u.y = u.py = s[1] + (n % 2) * 0.2; n++; if (u.job) { u.order = u.job; u.job = null; } else if (b.rally && !b.unit && b.rally.id !== b.id) order(S, [u], b.rally); }
  return n;
}
function ring(S, P, on) {
  P.bell = on; const mine = S.ents.filter((e) => e.p === P.id && e.hp > 0), folk = mine.filter((e) => e.cls === 'folk'); if (!on) { for (const b of mine) if (b.guests && !b.unit && works(b)) goOut(S, b, b.guests.filter((i) => S.byId.get(i)?.belled)); for (const u of folk) { if (!u.in && u.belled && u.order.k === 'enter') { u.order = u.job || { k: 'idle' }; u.job = null; u.way = null; } u.belled = false; } return true; }
  const homes = mine.filter((b) => !b.unit && b.done && works(b) && b.guests && !BUILDINGS[b.type].onlyFriars && !BUILDINGS[b.type].onlyAir), left = new Map(homes.map((b) => [b, roomIn(S, b)]));
  for (const u of folk) { if (u.in) continue; let best = null, bd = 1e9; for (const b of homes) { if (left.get(b) < 1) continue; const d = gap(u, b); if (d < bd) { bd = d; best = b; } } if (!best) break; left.set(best, left.get(best) - 1); const o = u.order.k === 'drop' ? u.order.then : u.order; u.job = o && ['gather', 'farm', 'build', 'hunt'].includes(o.k) ? o : null; u.belled = true; u.queue.length = 0; u.order = { k: 'enter', b: best.id }; u.way = null; u.stuck = 0; } return true;
}

function remove(S, e) {
  S.byId.delete(e.id); if (e.unit) return; for (let j = e.ty; j < e.ty + e.size; j++) for (let i = e.tx; i < e.tx + e.size; i++) { const k = j * S.N + i; if (S.at[k] === e.id) { S.at[k] = 0; S.solid[k] = 0; } }
  if (e.wasGate || BUILDINGS[e.type].wall || (BUILDINGS[e.type].track && !BUILDINGS[e.type].flat)) S.ver++; else S.loose++;
}
function count(S) {
  for (const P of S.players) { P.pop = 0; P.cap = 0; P.halls = 0; P.folk = 0; P.has = {}; }
  for (const e of S.ents) { const P = S.players[e.p]; if (e.type === 'hall') P.halls++; if (e.unit) { P.pop += UNITS[e.type].pop; if (e.cls === 'folk') P.folk++; } else if (e.done) { P.has[e.type] = (P.has[e.type] || 0) + 1; P.cap += (BUILDINGS[e.type].pop || 0) + (e.type === 'cottage' ? stat(S, e.p, 'eco').cottage : 0); } }
  const more = S.rule.room || 0; for (const P of S.players) P.cap = Math.min(S.limit, P.cap + more);
}
function regrid(S) { for (const c of S.grid) c.length = 0; for (const e of S.ents) if (e.unit && !e.in) S.grid[(e.y / CELL | 0) * S.G + (e.x / CELL | 0)].push(e); }
/** Only the buildings, in the order they stand in S.ents, of everybody (-1) or of one player: whoever looks for one need not go through all the people. Made anew when something comes or goes. */
const HOUSES = new WeakMap(); function houses(S, p) {
  const L = S.ents, last = L[L.length - 1]; let h = HOUSES.get(S); if (!h || h.tick !== S.tick || h.n !== L.length || h.last !== last) { h = { tick: S.tick, n: L.length, last, all: [], by: S.players.map(() => []) }; for (const e of L) if (!e.unit) { h.all.push(e); h.by[e.p]?.push(e); } HOUSES.set(S, h); } return p < 0 ? h.all : h.by[p] || [];
}
const found = [];
function near(S, x, y, r) {
  found.length = 0; const g = S.G, x0 = Math.max(0, (x - r) / CELL | 0), x1 = Math.min(g - 1, (x + r) / CELL | 0), y0 = Math.max(0, (y - r) / CELL | 0), y1 = Math.min(g - 1, (y + r) / CELL | 0);
  for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) for (const e of S.grid[j * g + i]) if (e.hp > 0) found.push(e); return found;
}
export function gap(e, t) {
  if (t.unit) { const dx = t.x - e.x, dy = t.y - e.y; return Math.max(0, Math.sqrt(dx * dx + dy * dy) - t.r - (e.r || 0)); }
  return Math.max(0, rectGap(e.x, e.y, t.air ? t.x - t.size / 2 : t.tx, t.air ? t.y - t.size / 2 : t.ty, t.size, t.size) - (e.r || 0));
}
function rectGap(x, y, rx, ry, w, h) { const dx = Math.max(rx - x, 0, x - rx - w), dy = Math.max(ry - y, 0, y - ry - h); return Math.sqrt(dx * dx + dy * dy); }
export const foes = (S, a, b) => a !== -1 && b !== -1 && S.players[a].team !== S.players[b].team && !S.truce;
/** Rolling ground counts: from above a blow lands harder. */
const tall = (S, x, y) => S.height[Math.round(y) * (S.N + 1) + Math.round(x)] || 0;

/** A submarine has to come up before it can fire, which takes so many steps, and stays up for so many afterwards: that is when everybody else can reach it. */
const SURFACE = 24, LOUD = 120;
/** How near a submarine has to come before a Radar finds it. */
export const RADAR_EARS = 13;
/** Whether a submarine is under the water now (it goes down by itself, unless its captain was told to stay up: surf), and which sides hear it there: whoever has ears (warships, shipyards, other submarines, with Sonar further; from the Modern Age on also a Radar), and anybody who is nearly on top of it. Very deep water swallows the noise. */
function dive(S, u, st) {
  const here = S.terrain[(u.y | 0) * S.N + (u.x | 0)], was = u.heard || 0; if (u.aim) u.loud = S.tick; u.under = !u.surf && abyss(here) && S.tick - (u.loud ?? -LOUD) >= LOUD; u.heard = 0; if (!u.under) return; const k = (here === T.DEEP ? 0.62 : 1) * (st.quiet ? 0.72 : 1);
  for (const o of near(S, u.x, u.y, 12)) { if (o.p < 0 || o.in || S.players[o.p].team === S.players[u.p].team) continue; const r = Math.max(1.1, (stat(S, o.p, o.type).ears || 0) * k), dx = o.x - u.x, dy = o.y - u.y; if (dx * dx + dy * dy < r * r) u.heard |= 1 << S.players[o.p].team; }
  for (const o of houses(S, -1)) { if (!o.done || o.hp <= 0 || o.p < 0) continue; const ears = o.type === 'outpost' ? (S.players[o.p].charter > 6 && works(o) ? RADAR_EARS * k : 0) : BUILDINGS[o.type].ears ? stat(S, o.p, o.type).ears * k : 0; if (ears && S.players[o.p].team !== S.players[u.p].team && gap(u, o) < ears) u.heard |= 1 << S.players[o.p].team; }
  const fresh = u.heard & ~was; if (fresh) { u.told ||= {}; for (const P of S.players) if ((fresh >> P.team) & 1 && S.tick - (u.told[P.team] ?? -9999) > 30 * TPS) { u.told[P.team] = S.tick; S.events.push({ k: 'sonar', p: u.p, team: P.team, id: u.id, x: u.x, y: u.y }); } }
}
/** Hooves and wheels sink in where people on foot still get through. */
const HEAVY = new Set(['rider', 'heavy', 'camel', 'mount', 'raid', 'cart']);
// ── walking ─────────────────────────────────────────────────────────────────────────────────────
function act(S, u, a) { if (u.act !== a) { u.act = a; u.actAt = S.tick; } }
function walk(S, u, tx, ty) {
  const st = stat(S, u.p, u.type), team = side(S, u), dx = tx - u.x, dy = ty - u.y, d = Math.sqrt(dx * dx + dy * dy); if (d < 1e-4) return true; if (u.up > 0) { u.up--; act(S, u, 'idle'); u.stuck = 0; return false; }
  let v = Math.min(st.speed, u.order.v || 99) / TPS; if (u.cls === 'ram') v *= 1 + 0.05 * u.guests.length; const here = S.terrain[(u.y | 0) * S.N + (u.x | 0)]; if (u.sea) { if (S.frozen && (here === T.RIVER || here === T.REEDS)) { act(S, u, 'idle'); u.stuck = 0; return false; } if (here === T.REEDS) v *= 0.6; } else if (u.air) v *= 1; else if (here === T.FORD) v *= 0.75; else if (here === T.MARSH) v *= 0.62; else if ((here === T.RIVER || here === T.REEDS) && S.frozen) v *= st.ice || 0.9; else if (here === T.REEDS) v *= HEAVY.has(u.cls) || UNITS[u.type].engine ? 0.45 : 0.66;
  const s = Math.min(1, v / d), nx = u.x + dx * s, ny = u.y + dy * s, inside = S.paths.open(u.x | 0, u.y | 0, team); u.dx = dx / d; u.dy = dy / d; act(S, u, 'walk');
  if (!inside || S.paths.open(nx | 0, ny | 0, team)) { u.x = nx; u.y = ny; } else if (S.paths.open(nx | 0, u.y | 0, team)) u.x = nx; else if (S.paths.open(u.x | 0, ny | 0, team)) u.y = ny; else u.stuck += 2;
  u.x = Math.min(S.N - 0.01, Math.max(0.01, u.x)); u.y = Math.min(S.N - 0.01, Math.max(0.01, u.y)); return s === 1;
}
/** Walk towards a patch of ground; true when it is within reach. */
function goTo(S, u, x, y, w, h, reach) {
  if (u.air) return rectGap(u.x, u.y, x, y, w, h) <= Math.max(reach, 0.3) || walk(S, u, x + w / 2, y + h / 2);
  if (rectGap(u.x, u.y, x, y, w, h) <= reach) return true; const team = side(S, u);
  if (!u.way || S.tick - u.wayAt >= 6 || ((u.x - u.way[0]) * (u.x - u.way[0]) + (u.y - u.way[1]) * (u.y - u.way[1]) < 0.04)) { u.way = S.paths.next(team, x, y, w, h, u.x, u.y); if (!u.way && S.paths.open(u.x | 0, u.y | 0, team)) u.way = S.paths.next(team, x, y, w, h, u.x, u.y, true); u.wayAt = S.tick; if (!u.way) { u.stuck += 6; act(S, u, 'idle'); return false; } }
  walk(S, u, u.way[0], u.way[1]); return false;
}
function spread(S, u) {
  const team = side(S, u); let px = 0, py = 0; for (const o of near(S, u.x, u.y, u.r > 0.65 ? 1.9 : 1.3)) { if (o === u || !o.air !== !u.air) continue; const dx = u.x - o.x, dy = u.y - o.y, min = u.r + o.r, q = dx * dx + dy * dy; if (q >= min * min) continue; const d = Math.sqrt(q); if (d < 1e-3) { px += (u.id & 1 ? 1 : -1) * 0.02; py += (u.id & 2 ? 1 : -1) * 0.02; continue; } const f = (min - d) / d * (u.act === 'work' && o.act !== 'work' ? 0.08 : 0.24); px += dx * f; py += dy * f; if (u.act === 'walk' && o.act === 'walk' && u.dx * o.dx + u.dy * o.dy < -0.2) { px -= u.dy * 0.05; py += u.dx * 0.05; } /* two who meet head on: each keeps to the right */ }
  if (!px && !py) return; const l = Math.sqrt(px * px + py * py), k = l > 0.09 ? 0.09 / l : 1, nx = u.x + px * k, ny = u.y + py * k; if (S.paths.open(nx | 0, u.y | 0, team)) u.x = nx; if (S.paths.open(u.x | 0, ny | 0, team)) u.y = ny;
}

// ── fighting ────────────────────────────────────────────────────────────────────────────────────
function hurt(S, by, byType, t, k = 1) {
  if (t.hp <= 0 || t.in) return; if (safe(t)) { t.hitAt = S.tick; if (S.tick - (t.rang ?? -99) > 12) { t.rang = S.tick; S.events.push({ k: 'held', x: t.x, y: t.y, id: t.id }); } } const a = stat(S, by.p, byType), d = stat(S, t.p, t.type), far = (a.range || 0) >= 2; let raw = a.atk * k * versus(hits(a), d); if (t.sea && !by.unit && stat(S, by.p, 'eco').heated) raw *= 1.5; if (!t.unit) { const e = stat(S, by.p, 'eco'); if (a.engine) raw *= e.siege; else if (a.cls === 'folk') raw += e.sap; else if (a.cls === 'foot' || a.cls === 'guard') raw += e.arson; if (a.cls === 'ram' && by.guests) raw *= 1 + 0.12 * by.guests.length; } if (a.fury && by.unit) raw *= 1 + a.fury * (1 - Math.max(0, by.hp) / a.hp); if (by.x != null) { const up = tall(S, by.x, by.y) - tall(S, t.x, t.y); if (up > 0.55) raw *= 1.25; else if (up < -0.55) raw *= 0.8; }
  t.hp -= Math.max(1, raw - (far && !THROWS[hits(a)] ? d.pierce : d.melee)) * (safe(t) ? DOORS.hit : 1); t.hitAt = S.tick; t.hitBy = by.id; if (S.tick - (S.players[t.p].alarm || -999) > 200) { S.players[t.p].alarm = S.tick; S.events.push({ k: 'attacked', p: t.p, x: t.x, y: t.y }); }
  if (t.hp > 0) { if (t.unit && t.order.k === 'idle' && (soldier(t) || t.type === 'boar') && !t.hold && t.stance !== 3 && by.hp > 0 && by.id && reaches(d, by) && !hidden(S, by, t.p)) t.order = { k: 'attack', t: by.id, home: [t.x, t.y] }; return; }
  const A = S.players[by.p], D = S.players[t.p]; if (t.unit) { A.tally.killed++; D.tally.lost++; } else A.tally.razed++; S.events.push({ k: t.unit ? 'die' : 'fall', id: t.id, p: t.p, by: by.p, type: t.type, x: t.x, y: t.y, dx: t.dx, dy: t.dy, size: t.size });
}
/** A shot at a target, or at bare ground (t = null). */
function loose(S, e, st, t, x, y, f = 1, late = 0) { const dx = x - e.x, dy = y - e.y, d = Math.sqrt(dx * dx + dy * dy), kind = firesOf(st), fly = kind === 'thermo' ? FALL : Math.max(2, Math.round(d / (FLIGHT[kind] || 13) * TPS)) + late; S.shots.push({ id: S.nextId++, p: e.p, by: e.id, byType: e.type, t: t ? t.id : 0, x0: e.x, y0: e.y, x1: x, y1: y, at: S.tick + late, end: S.tick + fly, kind, hp: e.hp, f }); }
/** A bomber lets one go, and flies home for more when that was the last. */
function drop(S, u, st, t, x, y) { u.cd = Math.round(st.rate * TPS); u.act = 'hit'; u.actAt = S.tick; u.spent = (u.spent || 0) + 1; loose(S, u, st, t, x, y); S.events.push({ k: 'shoot', id: u.id, kind: 'thermo', x: u.x, y: u.y }); if (u.spent >= st.bombs) { const o = u.order; u.order = { k: 'rearm', b: 0, n: 0, then: o.k === 'attack' ? o : null }; u.stuck = 0; } }
const empty = (u, st) => !!st.bombs && (u.spent || 0) >= st.bombs;
/** The nearest airfield of one's own side that is open. */
function strip(S, u) { let best = null, bd = 1e9; for (const b of S.ents) if (b.type === 'airfield' && b.done && b.hp > 0 && S.players[b.p]?.team === S.players[u.p].team && works(b)) { const d = gap(u, b); if (d < bd) { bd = d; best = b; } } return best; }
/** A thermobaric bomb: a cloud of fuel that burns all at once. The pressure goes round corners and into every room, so whoever shelters in a building is hurt as well; trees fall, and one's own people are not spared. Behind closed blast doors nobody is hurt, and little of it reaches the building. */
function thermobaric(S, by, s, st) {
  const R = st.splash, q = { x: s.x1, y: s.y1 }; for (const e of S.ents.slice()) {
    if (e.hp <= 0 || e.in || e.air || e.under || e.p < 0 && !e.unit) continue; const d = gap(q, e); if (d >= R) continue; const k = 1 - 0.6 * d / R; if (e.p === -1 || S.players[e.p].team === S.players[s.p].team) { if (e.p >= 0 && !S.truce && e.id !== s.by && d < R * 0.7) bruise(S, by, s.byType, e); continue; } if (S.truce) continue;
    hurt(S, by, s.byType, e, k * s.f); if (e.guests?.length && !e.unit && !safe(e)) for (const i of e.guests.slice()) { const u = S.byId.get(i); if (!u || u.hp <= 0) continue; u.hp -= st.atk * 0.4 * k; u.hitAt = S.tick; if (u.hp <= 0) { S.players[u.p].tally.lost++; S.players[s.p].tally.killed++; if (S.own) S.events.push({ k: 'die', id: u.id, p: u.p, by: s.p, type: u.type, x: u.x, y: u.y, dx: u.dx, dy: u.dy, blast: true }); } }
  }
  raze(S, s.x1, s.y1, R * 0.9); S.events.push({ k: 'land', kind: 'thermo', x: s.x1, y: s.y1, r: R });
}
/** The same bomb out of the clear sky (from the codes, or from the arbiter of a match): it knows neither friend nor foe. */
function firestorm(S, s) {
  const B = UNITS.bomber, R = B.splash * 1.25, q = { x: s.x1, y: s.y1 }; for (const e of S.ents.slice()) {
    if (e.hp <= 0 || e.in || e.air || e.under || (e.p < 0 && !e.unit)) continue; const d = gap(q, e); if (d >= R) continue; const st = stat(S, e.p, e.type), k = 1 - 0.6 * d / R; e.hp -= Math.max(1, B.atk * k * versus(B.shot, st) * (e.unit ? 1 : 1.6) - st.melee) * (safe(e) ? DOORS.hit : 1); e.hitAt = S.tick; if (e.hp <= 0) die(S, e, s.p);
    if (e.guests?.length && !e.unit && !safe(e)) for (const i of e.guests.slice()) { const u = S.byId.get(i); if (u?.hp > 0 && (u.hp -= B.atk * 0.4 * k) <= 0) die(S, u, s.p); }
  }
  raze(S, s.x1, s.y1, R * 0.9); S.events.push({ k: 'land', kind: 'thermo', x: s.x1, y: s.y1, r: R });
}
/** Petards and demolition ships: one blast that reaches everything around, and nobody comes back from it. */
function blast(S, e, st) {
  if (e.hp <= 0) return; for (const o of near(S, e.x, e.y, st.burst + 0.6).slice()) if (foes(S, e.p, o.p) && gap(e, o) < st.burst) hurt(S, e, e.type, o); for (const o of S.ents) if (!o.unit && o.hp > 0 && foes(S, e.p, o.p) && gap(e, o) < st.burst * 0.8) hurt(S, e, e.type, o);
  raze(S, e.x, e.y, st.burst * 0.6); /* no tree next to so much powder */ e.hp = 0; S.players[e.p].tally.lost++; S.events.push({ k: 'land', kind: 'blast', x: e.x, y: e.y }); S.events.push({ k: 'die', id: e.id, p: e.p, type: e.type, x: e.x, y: e.y, dx: e.dx, dy: e.dy, blast: true });
}
function strike(S, e, st, t) {
  if (st.burst) return blast(S, e, st); if (st.bombs) return drop(S, e, st, t, t.x, t.y); e.cd = Math.round(st.rate * TPS); if (e.unit) { e.act = 'hit'; e.actAt = S.tick; } if (st.dives) { e.loud = S.tick; e.under = false; }
  if ((st.range || 0) >= 2) { loose(S, e, st, t, t.x, t.y); S.events.push({ k: 'shoot', id: e.id, kind: S.shots[S.shots.length - 1].kind, x: e.x, y: e.y }); }
  else { hurt(S, e, e.type, t); S.events.push({ k: 'clash', kind: st.cls, x: t.x, y: t.y, stone: !t.unit }); }
}
function seek(S, e, r, walls) {
  let best = null, score = 1e9; const st0 = stat(S, e.p, e.type), c = st0.cls, min = st0.min || 0;
  if (c !== 'ram' && c !== 'blast') for (const o of near(S, e.x, e.y, r)) { if (!foes(S, e.p, o.p) || (o.sea !== !!e.sea && (st0.range || 0) < 1) || !reaches(st0, o) || hidden(S, o, e.p)) continue; const d = gap(e, o); if (d > r || d < min) continue; const q = d - (versus(hits(st0), UNITS[o.type]) - 1) * 1.2 + (o.cls === 'folk' ? 1.5 : 0); if (q < score) { score = q; best = o; } }
  if (best || !walls) return best;
  for (const o of houses(S, -1)) { if (o.hp <= 0 || !foes(S, e.p, o.p)) continue; const d = gap(e, o); if (d > r || safe(o) || !reaches(st0, o)) continue; const q = d + (BUILDINGS[o.type].wall ? 4 : 0) + (o.type === 'field' ? 6 : BUILDINGS[o.type].track ? 9 : 0) - (BUILDINGS[o.type].atk ? 2 : 0); if (q < score) { score = q; best = o; } } return best;
}
/** How far soldiers look for a fight of their own accord: as far as they see, only nearby, only what is in reach, or not at all (peace). */
const eager = (u, st) => (u.stance === 3 ? 0 : u.hold ? Math.max(0.5, st.range || 0) : u.stance === 1 ? Math.max(st.range || 0, 4) : st.sight);
function attack(S, u, st, t) {
  const d = gap(u, t), r = Math.max(0.16, arm(st)); if (st.min && d < st.min) { if (st.engine || u.hold) act(S, u, 'idle'); else walk(S, u, Math.min(S.N - 1, Math.max(1, u.x * 2 - t.x)), Math.min(S.N - 1, Math.max(1, u.y * 2 - t.y))); return; }
  if (d <= r) { const dx = t.x - u.x, dy = t.y - u.y, l = Math.sqrt(dx * dx + dy * dy) || 1; u.dx = dx / l; u.dy = dy / l; u.stuck = 0; if (st.packs && u.up < st.packs) { u.up++; act(S, u, 'idle'); return; } if (u.under && u.cd <= SURFACE) { u.loud = S.tick; u.under = false; u.cd = SURFACE; } /* up first */ if (u.cd <= 0) strike(S, u, st, t); else if (u.act !== 'hit' || S.tick - u.actAt > 14) act(S, u, 'ready'); return; }
  if (u.hold && (u.order.home || u.order.onward)) { act(S, u, 'idle'); return; } /* whoever stands stays, unless told to go there */ if (u.air) { walk(S, u, t.x, t.y); return; }
  if (u.sea) { if (!u.shore || S.tick - u.shoreAt > 30) { u.shore = shoreSpot(S, t.x, t.y, Math.max(2, r + (t.size || 0) / 2)); u.shoreAt = S.tick; } if (!u.shore) { u.stuck += 8; return; } goTo(S, u, u.shore[0], u.shore[1], 1, 1, 0.4) && (u.stuck += 2); return; }
  if (t.unit) { if (d < 6 && S.paths.clear(u.x, u.y, t.x, t.y, side(S, u))) { walk(S, u, t.x, t.y); return; } goTo(S, u, Math.floor(t.x / 3) * 3, Math.floor(t.y / 3) * 3, 3, 3, 0); } else goTo(S, u, t.tx, t.ty, t.size, t.size, u.r + r * 0.92);
}

// ── settlers ────────────────────────────────────────────────────────────────────────────────────
function nearestNode(S, x, y, kind, r) { let best = -1, bd = r * r; const x0 = Math.max(0, x - r | 0), x1 = Math.min(S.N - 1, x + r | 0), y0 = Math.max(0, y - r | 0), y1 = Math.min(S.N - 1, y + r | 0); for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const k = j * S.N + i; if (S.nodeK[k] !== kind) continue; const dx = i + 0.5 - x, dy = j + 0.5 - y, q = dx * dx + dy * dy; if (q < bd && edge(S, i, j, kind === K.FISH ? 50 : 99)) { bd = q; best = k; } } return best; }
/** Can somebody stand beside it? Fish are reached from the water, everything else on foot. */
const edge = (S, i, j, t) => S.paths.open(i + 1, j, t) || S.paths.open(i - 1, j, t) || S.paths.open(i, j + 1, t) || S.paths.open(i, j - 1, t);
export { nearestNode, loose };
/** How many tiles of way it is worth to have a tree, a bush, a shoal to oneself. */
const CROWD = [0, 5, 1.1, 0.8, 0.8, 0.4, 6];
/** Who works on what, counted when somebody asks. It holds for one step, or for one order. */
const BUSY = new WeakMap(), jobOf = (u) => (u.order.k === 'drop' ? u.order.then : u.order);
function busy(S) { let m = BUSY.get(S); if (m) return m; BUSY.set(S, m = new Map()); for (const e of S.ents) if (e.unit && e.hp > 0) { const o = jobOf(e); if (o?.k === 'gather') m.set(o.i, (m.get(o.i) || 0) + 1); } return m; }
function claim(S, u, i) { const m = busy(S), o = jobOf(u); if (o?.k === 'gather') m.set(o.i, (m.get(o.i) || 1) - 1); m.set(i, (m.get(i) || 0) + 1); return i; }
/** What somebody should work on: the nearest on foot, from where they stand or from another spot. Things others work on seem farther away, and so do those far from where the load is brought. */
function pick(S, u, kind, r, { x = u.x, y = u.y, not = -1, home = 0.5 } = {}) {
  const m = busy(S), o = jobOf(u), mine = o?.k === 'gather' ? o.i : -1, res = NODE_RES[kind], N = S.N, drops = home ? S.ents.filter((b) => !b.unit && b.p === u.p && b.done && b.hp > 0 && BUILDINGS[b.type].drop?.includes(res)) : []; let best = -1, score = 1e9;
  S.paths.around(side(S, u), x | 0, y | 0, r * 10, (i, d) => { if (S.nodeK[i] !== kind || i === not) return score * 10; let s = d / 10 + CROWD[kind] * ((m.get(i) || 0) - (i === mine ? 1 : 0)); if (s < score && drops.length) { const cx = i % N, cy = (i - cx) / N; let h = 24; for (const b of drops) h = Math.min(h, rectGap(cx + 0.5, cy + 0.5, b.tx, b.ty, b.size, b.size)); s += h * home; } if (s < score) { score = s; best = i; } return score * 10; }); return best;
}
/** One of a group that was sent to a tree: this one, or the next that nobody has yet. */
function share(S, u, i, kind) {
  const N = S.N, beside = (k) => { const x = k % N, y = (k - x) / N; let b = null, bd = 1e9; for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (S.paths.open(x + a, y + c, side(S, u))) { const d = (x + a + 0.5 - u.x) * (x + a + 0.5 - u.x) + (y + c + 0.5 - u.y) * (y + c + 0.5 - u.y); if (d < bd) { bd = d; b = [x + a, y + c]; } } return b; };
  let at = beside(i); if (!at) { const k = nearestNode(S, i % N + 0.5, (i / N | 0) + 0.5, kind, 9); if (k < 0) return i; i = k; at = beside(k); if (!at) return i; } const k = pick(S, u, kind, 10, { x: at[0], y: at[1], home: 0 }); return k < 0 ? i : k;
}
/** Hands full of something else, and a place to leave it is near: that first. */
function lighten(S, u, res, o) { if (u.load < 2 || u.loadRes === res) return o; const b = dropFor(S, u, u.loadRes); return b && gap(u, b) < 6 ? { k: 'drop', then: o } : o; }
/** Nothing of that kind is left near: other food for those who brought food, home with the load for the rest. */
function instead(S, u, kind) {
  let o = null; if (u.sea) { const f = freeField(S, u, 16); if (f) { f.worker = u.id; o = { k: 'farm', b: f.id }; } }
  else if (NODE_RES[kind] === 0) { const flock = herd(S, u, 11); if (kind === K.MEAT && flock) o = { k: 'hunt', t: flock.id }; else for (const q of [K.BERRY, K.MEAT]) if (!o && q !== kind) { const i = pick(S, u, q, 14); if (i >= 0) o = { k: 'gather', i: claim(S, u, i), kind: q }; } if (!o && flock) o = { k: 'hunt', t: flock.id }; if (!o) { const f = freeField(S, u, 16); if (f) { f.worker = u.id; o = { k: 'farm', b: f.id }; } } }
  if (u.queue.length) o = null; if (u.load > 0) u.order = { k: 'drop', then: o }; else if (o) u.order = o; else next(S, u); u.way = null; u.stuck = 0;
}
function dropFor(S, u, res, shut = false) { let best = null, bd = 1e9; for (const b of houses(S, u.p)) { if (b.p !== u.p || !b.done || b.hp <= 0 || !BUILDINGS[b.type].drop?.includes(res) || (!shut && !works(b))) continue; const d = gap(u, b); if (d < bd) { bd = d; best = b; } } return best; }
function freeField(S, u, r) { const kind = u.sea ? 'fishtrap' : 'field'; let best = null, bd = r; for (const b of houses(S, u.p)) { if (b.type !== kind || b.p !== u.p || !b.done || b.hp <= 0) continue; const w = S.byId.get(b.worker); if (w && w !== u && w.order.b === b.id) continue; const d = gap(u, b); if (d < bd) { bd = d; best = b; } } return best; }
function take(S, u, st, res, rate) {
  if (u.loadRes !== res) { u.load = 0; u.loadRes = res; } act(S, u, 'work'); const e = stat(S, u.p, 'eco'), v = rate * RATE[res] * (u.sea ? e.fish : e[['grain', 'timber', 'stone', 'silver'][res]]) / TPS; u.load += v; return u.load >= e.carry * (u.sea ? 2 : 1);
}
/** Where a trader may go: the nearest market (a harbour for ships) to a place that has a way to it, one's own or somebody else's. An enemy's only when it is the one they trade with already. */
function stall(S, u, own, x, y, who = -1, not = 0) {
  const team = side(S, u), l = []; for (const m of houses(S, -1)) if (m.type === (u.sea ? 'harbour' : 'market') && m.done && m.hp > 0 && m.id !== not && (own ? m.p === u.p : m.p !== u.p && (m.p === who || S.players[m.p].team === S.players[u.p].team))) l.push({ m, d: (m.x - x) * (m.x - x) + (m.y - y) * (m.y - y) }); l.sort((a, b) => a.d - b.d || a.m.id - b.m.id);
  for (const { m } of l.slice(0, 3)) if (gap(u, m) < 0.4 || S.paths.next(team, m.tx, m.ty, m.size, m.size, u.x, u.y)) return m; return null;
}
const bound = (o, m) => { if (o.back) o.h = m.id; else { o.m = m.id; o.who = m.p; o.x = m.x; o.y = m.y; } o.tries = 0; }, any = (S, u, o) => S.ents.some((m) => m.type === (u.sea ? 'harbour' : 'market') && m.done && m.hp > 0 && (o.back ? m.p === u.p : m.p === o.who || (m.p !== u.p && S.players[m.p].team === S.players[u.p].team)));
/** Just before the ice breaks no trader sets foot on it any more: they wait on the bank. */
function thaws(S, u) { if (!S.frozen || u.sea || !u.way || S.cal.year - S.tick % S.cal.year > 240) return false; const i = (u.way[1] | 0) * S.N + (u.way[0] | 0); if (S.terrain[i] !== T.RIVER || S.terrain[(u.y | 0) * S.N + (u.x | 0)] === T.RIVER) return false; act(S, u, 'idle'); u.stuck = 0; return true; }
function next(S, u) { u.stuck = 0; u.way = null; u.order = u.queue.length ? u.queue.shift() : { k: 'idle' }; if (u.order.k === 'idle') act(S, u, 'idle'); }
function afterBuild(S, u, b) {
  if (u.queue.length) return next(S, u); if (b.type === 'harbour') { const i = pick(S, u, K.FISH, 5); if (i >= 0) { u.order = { k: 'gather', i: claim(S, u, i), kind: K.FISH }; return; } } if (b.type === 'field' || b.type === 'fishtrap') { const f = freeField(S, u, 8); if (f) { f.worker = u.id; u.order = { k: 'farm', b: f.id }; return; } }
  for (const o of houses(S, u.p)) if (o.p === u.p && !o.done && o.hp > 0 && gap(u, o) < 9) { u.order = { k: 'build', b: o.id }; return; }
  const drop = BUILDINGS[b.type].drop; if (drop && b.type !== 'harbour') { let o = null, bd = 1e9; for (const kind of [K.BERRY, K.TREE, K.SILVER, K.STONE]) if (drop.includes(NODE_RES[kind])) { const i = pick(S, u, kind, 9, { home: 1 }), x = i % S.N; if (i < 0) continue; const d = rectGap(x + 0.5, (i - x) / S.N + 0.5, b.tx, b.ty, b.size, b.size) - (kind === K.BERRY ? 5 : 0); if (d < bd) { bd = d; o = { k: 'gather', i, kind }; } } if (o) { claim(S, u, o.i); u.order = lighten(S, u, NODE_RES[o.kind], o); return; } } next(S, u); /* whoever built a place for goods starts to fill it */
}

/** A beast becomes meat that lies on the ground and is gathered like berries. */
function butcher(S, t, by = -1) {
  t.hp = 0; S.events.push({ k: 'die', id: t.id, p: t.p, by, type: t.type, x: t.x, y: t.y, dx: t.dx, dy: t.dy }); const cx = t.x | 0, cy = t.y | 0;
  for (let r = 0; r < 4; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const x = cx + i, y = cy + j, k = y * S.N + x; if (!S.paths.open(x, y, 98) || S.at[k]) continue; S.nodeK[k] = K.MEAT; S.nodeA[k] = UNITS[t.type].food; S.events.push({ k: 'meat', i: k, x, y, type: t.type }); return k; } return -1;
}
function graze(S, u) {
  if (u.order.k !== 'idle') return; const wild = u.p < 0, beat = (S.tick + u.id * 7) % 10 === 0;
  if (beat && u.type === 'sheep') { let mine = false, taker = null, bd = 1e9; for (const o of near(S, u.x, u.y, 4)) { if (o.p < 0 || o.cls === 'beast' || !S.players[o.p].alive) continue; if (o.p === u.p) { mine = true; break; } const dx = o.x - u.x, dy = o.y - u.y, d = dx * dx + dy * dy; if (d < bd) { bd = d; taker = o; } } if (!mine && taker && bd < (wild ? 16 : 6)) { u.p = taker.p; S.events.push({ k: 'found', p: u.p, x: u.x, y: u.y, type: u.type }); } }
  if (beat && u.type === 'deer') { let bx = 0, by = 0; for (const o of near(S, u.x, u.y, 3.2)) if (o.p >= 0 && o.cls !== 'beast') { bx += u.x - o.x; by += u.y - o.y; } const l = Math.sqrt(bx * bx + by * by); if (l > 0.01) { const x = Math.min(S.N - 2, Math.max(2, u.x + bx / l * 5)), y = Math.min(S.N - 2, Math.max(2, u.y + by / l * 5)); if (S.paths.open(x | 0, y | 0, 98)) { u.order = { k: 'move', x, y, fx: x | 0, fy: y | 0 }; return; } } }
  if ((S.tick + u.id * 13) % 170 === 0 && S.rng.int(3) === 0) { const x = u.x + (S.rng.int(21) - 10) * 0.12, y = u.y + (S.rng.int(21) - 10) * 0.12; if (x > 1 && y > 1 && x < S.N - 1 && y < S.N - 1 && S.paths.open(x | 0, y | 0, side(S, u))) u.order = { k: 'move', x, y, fx: x | 0, fy: y | 0, v: 0.45 }; }
}
/** A friar wins somebody over: they change sides where they stand. */
function winOver(S, u, t) {
  u.faith = 0; const from = t.p; if (t.unit && stat(S, from, 'eco').heresy) { t.hp = 0; S.players[from].tally.lost++; S.events.push({ k: 'die', id: t.id, p: from, type: t.type, x: t.x, y: t.y, dx: t.dx, dy: t.dy }); return; } t.p = u.p; HOUSES.delete(S); if (t.lit) t.lit = S.tick; /* a Wonder that changes hands begins its year anew */ if (t.unit) { t.queue.length = 0; t.order = { k: 'idle' }; t.job = null; t.belled = false; t.way = null; t.stance = 0; t.hold = false; const a = stat(S, from, t.type).hp, b = stat(S, u.p, t.type).hp; t.hp = Math.min(b, t.hp * b / a); if (t.guests) for (const i of t.guests) { const g = S.byId.get(i); if (g) { g.hp = 0; g.in = 0; S.players[g.p].tally.lost++; } } if (t.guests) t.guests = []; S.players[from].tally.lost++; }
  else { for (const q of t.queue) if (q.tech === 'charter') S.players[from].advancing = false; else if (q.tech) S.players[from]['doing_' + q.tech] = false; t.queue.length = 0; t.rally = null; if (t.guests) goOut(S, t); if (BUILDINGS[t.type].gate) for (let j = t.ty; j < t.ty + t.size; j++) for (let i = t.tx; i < t.tx + t.size; i++) S.solid[j * S.N + i] = 2 + S.players[u.p].team; S.ver++; }
  S.events.push({ k: 'won', p: u.p, from, id: t.id, type: t.type, x: t.x, y: t.y, unit: !!t.unit });
}

function updateUnit(S, u) {
  const st = stat(S, u.p, u.type), o = u.order; if (u.cd > 0) u.cd--; if (st.dives) { if (u.aim || u.taking) ready(S, u); if ((S.tick + u.id) % 5 === 0) dive(S, u, st); if (u.aim) { act(S, u, 'idle'); u.stuck = 0; return; } /* it lies still while the count runs */ }
  if (u.in) { const b = S.byId.get(u.in); if (!b) { u.in = 0; return; } u.x = u.px = b.x; u.y = u.py = b.y; if (u.spent && b.type === 'airfield' && S.tick % REARM === 0) u.spent = 0; if ((S.tick + u.id) % TPS === 0) { u.hp = Math.min(st.hp, u.hp + (b.unit ? 0.4 : b.type === 'airfield' ? st.hp * 0.03 : b.type === 'keep' ? 3 : b.type === 'abbey' ? 3 : 1.6) * stat(S, u.p, 'eco').nurse); u.faith = Math.min(1, u.faith + 0.03 * stat(S, u.p, 'eco').faith); } return; }
  if (u.cls === 'folk' && S.players[u.p].revolt) { act(S, u, 'idle'); u.stuck = 0; spread(S, u); return; } /* they are in the streets */
  if (u.cls === 'beast' && u.type !== 'boar') graze(S, u);
  if (u.cls === 'friar') {
    if (u.faith < 1) u.faith = Math.min(1, u.faith + stat(S, u.p, 'eco').faith / (55 * TPS)); if (u.relic) { const r = S.relics[u.relic - 1]; r.x = u.x; r.y = u.y; }
    if (o.k === 'idle' && (S.tick + u.id) % TPS === 0) { let b = null, low = 0.995; for (const f of near(S, u.x, u.y, 5)) { if (f === u || f.p < 0 || S.players[f.p].team !== S.players[u.p].team || UNITS[f.type].engine || f.sea || f.cls === 'beast') continue; const v = f.hp / stat(S, f.p, f.type).hp; if (v < low) { low = v; b = f; } } if (b) { const full = stat(S, b.p, b.type).hp; b.hp = Math.min(full, b.hp + st.mend); u.dx = b.x - u.x; u.dy = b.y - u.y; act(S, u, 'work'); if (S.tick % 40 < TPS) S.events.push({ k: 'mend', x: b.x, y: b.y }); } }
  }
  if ((S.tick + u.id) % TPS === 0) {
    const t = S.terrain[(u.y | 0) * S.N + (u.x | 0)]; if (t === T.RIVER && !S.frozen && !u.sea && !u.air) { u.hp -= 6; if (u.hp <= 0) { S.players[u.p].tally.lost++; S.events.push({ k: 'drown', id: u.id, p: u.p, type: u.type, x: u.x, y: u.y }); return; } }
    if (st.hero && u.hp < st.hp && S.tick - (u.hitAt ?? -999) > 80) u.hp = Math.min(st.hp, u.hp + st.hp * 0.02);
    if (u.p >= 0 && u.hp < st.hp && soldier(u) && S.tick - (u.hitAt ?? -999) > 100 && stat(S, u.p, 'eco').mend) u.hp = Math.min(st.hp, u.hp + st.hp * 0.012);
    u.cold = S.harsh && S.season === 3 && soldier(u) && !u.sea && !u.air && !stat(S, u.p, 'eco').hardy && !warm(S, u); if (u.cold && u.hp > st.hp * 0.4) u.hp -= Math.max(0.35, st.hp * 0.006);
    if (st.heal) for (const f of near(S, u.x, u.y, st.warm)) if (f.p >= 0 && S.players[f.p].team === S.players[u.p].team) { const m = stat(S, f.p, f.type).hp; if (f.hp < m && S.tick - (f.hitAt ?? -999) > 60) f.hp = Math.min(m, f.hp + st.heal); }
  }
  switch (o.k) {
    case 'idle': if (u.act === 'walk' || (u.act === 'work' && (u.cls !== 'friar' || S.tick - u.actAt > 30))) act(S, u, 'idle'); if (st.bombs && (S.tick + u.id) % TPS === 0 && empty(u, st) && strip(S, u)) { u.order = { k: 'rearm', b: 0, n: 0, then: null }; break; } if (st.atk && soldier(u) && !empty(u, st) && u.stance !== 3 && (S.tick + u.id) % 7 === 0) { const t = seek(S, u, eager(u, st), false); if (t) u.order = { k: 'attack', t: t.id, home: [u.x, u.y] }; } break;
    case 'enter': {
      const b = S.byId.get(o.b); if (!b || !mayEnter(S, u, b)) { next(S, u); break; } if (u.relic && b.type === 'abbey') { if (!goTo(S, u, b.tx, b.ty, b.size, b.size, u.r + 0.3)) break; const r = S.relics[u.relic - 1]; r.by = 0; r.in = b.id; r.x = b.x; r.y = b.y; b.relics++; u.relic = 0; S.events.push({ k: 'relic', p: u.p, x: b.x, y: b.y, home: true }); next(S, u); break; }
      if (roomIn(S, b) < 1) { next(S, u); break; } const there = b.sea ? gap(u, b) < 1.7 || (goTo(S, u, (b.x | 0) - 1, (b.y | 0) - 1, 3, 3, 0.2) && gap(u, b) < 2.4) : b.unit ? goTo(S, u, b.x | 0, b.y | 0, 1, 1, u.r + 0.7) : goTo(S, u, b.tx, b.ty, b.size, b.size, u.r + 0.25); if (there) { if (u.relic) { const r = S.relics[u.relic - 1]; r.by = 0; u.relic = 0; } goIn(S, u, b); } else if (u.stuck > 220) next(S, u); break;
    }
    case 'fetch': { const r = S.relics[o.r - 1]; if (!r || r.by || r.in || u.relic) { next(S, u); break; } if (!goTo(S, u, r.x | 0, r.y | 0, 1, 1, 0.5)) { if (u.stuck > 220) next(S, u); break; } r.by = u.id; u.relic = r.id; S.events.push({ k: 'relic', p: u.p, x: u.x, y: u.y }); next(S, u); break; }
    case 'sway': {
      const t = S.byId.get(o.t); if (!t || t.hp <= 0 || t.in || !foes(S, u.p, t.p) || u.relic || (!t.unit && !works(t))) { next(S, u); break; } if (u.faith < 1) { act(S, u, 'idle'); break; } const d = gap(u, t); if (d > st.preach + (o.n ? 1.5 : 0)) { o.n = 0; if (t.unit) goTo(S, u, t.x | 0, t.y | 0, 1, 1, st.preach - 1.2); else goTo(S, u, t.tx, t.ty, t.size, t.size, st.preach * 0.9); if (u.stuck > 200) next(S, u); break; }
      if (!o.n) S.events.push({ k: 'preach', p: u.p, to: t.p, x: u.x, y: u.y }); act(S, u, 'work'); u.dx = t.x - u.x; u.dy = t.y - u.y; o.n = (o.n || 0) + 1; const firm = 1 + (t.unit ? UNITS[t.type].stubborn || 0 : 0) + 0.5 * stat(S, t.p, 'eco').creed, least = Math.round((t.unit ? 80 : 260) * firm); if (o.n >= least && o.n % 20 === 0 && (S.rng.int(100) < 28 / firm || o.n > least + 140 * firm)) { winOver(S, u, t); next(S, u); } break;
    }
    case 'hunt': {
      const t = S.byId.get(o.t); if (!t || t.hp <= 0) { const i = nearestNode(S, u.x, u.y, K.MEAT, 5); if (i >= 0) u.order = { k: 'gather', i, kind: K.MEAT }; else next(S, u); break; } const reach = t.type === 'deer' ? 3.6 : t.type === 'boar' ? 2.4 : 0.35, d = gap(u, t);
      if (d > reach) { if (d < 6 && S.paths.clear(u.x, u.y, t.x, t.y, side(S, u))) walk(S, u, t.x, t.y); else goTo(S, u, t.x | 0, t.y | 0, 1, 1, 0); if (u.stuck > 200) next(S, u); break; } u.dx = t.x - u.x; u.dy = t.y - u.y; u.stuck = 0; if (u.cd > 0) { act(S, u, 'work'); break; } u.cd = 30; act(S, u, 'work'); t.hp -= 6; t.hitAt = S.tick; S.events.push({ k: 'clash', kind: 'folk', x: t.x, y: t.y }); if (t.hp <= 0) { const i = butcher(S, t, u.p); if (i >= 0) u.order = { k: 'gather', i, kind: K.MEAT }; else next(S, u); } else if (t.type === 'boar' && t.order.k === 'idle') t.order = { k: 'attack', t: u.id, home: [t.x, t.y], leash: 100 }; break;
    }
    case 'haul': {
      if (o.wait > S.tick) { act(S, u, 'idle'); u.stuck = 0; break; }
      const to = S.byId.get(o.back ? o.h : o.m); if (!to || to.hp <= 0 || (to.p === u.p) !== o.back) { /* it fell, or belongs to somebody else now: on to the next one */ const m = o.back ? stall(S, u, true, u.x, u.y) : stall(S, u, false, o.x, o.y, o.who); if (m) bound(o, m); else if (any(S, u, o)) o.wait = S.tick + 100; else next(S, u); u.way = null; u.stuck = 0; break; }
      if (!works(to)) { act(S, u, 'idle'); u.stuck = 0; u.way = null; break; } if (thaws(S, u)) break;
      if (!goTo(S, u, to.tx, to.ty, to.size, to.size, u.r + 0.3)) {
        if (u.way ? u.stuck <= 260 : u.stuck < 30) break; const shut = !u.way; u.stuck = 0; u.way = null; if (!shut) break; // the way is closed: home by another market, or wait until somebody opens, and in the end trade elsewhere
        o.tries = (o.tries || 0) + 1; const m = o.back ? stall(S, u, true, u.x, u.y, -1, to.id) : o.tries > 5 ? stall(S, u, false, o.x, o.y, o.who, to.id) : null; if (m) { bound(o, m); break; } o.wait = S.tick + 100; const P = S.players[u.p]; if (S.tick - (P.noroad ?? -9999) > 600) { P.noroad = S.tick; S.events.push({ k: 'noroad', p: u.p, x: u.x, y: u.y }); } break;
      }
      u.stuck = 0; u.way = null; o.tries = 0;
      if (o.back) { if (o.got) { S.players[u.p].res[3] += o.got; S.players[u.p].tally.gathered += o.got; S.events.push({ k: 'trade', p: u.p, x: u.x, y: u.y, n: o.got }); } o.back = false; o.got = 0; } else { const h = S.byId.get(o.h); if (h && h.hp > 0) { const dx = to.x - h.x, dy = to.y - h.y, d = Math.sqrt(dx * dx + dy * dy); o.got = Math.round((d * d / 90 + d * 0.35) * stat(S, u.p, 'eco').haul); } o.back = true; } break;
    }
    case 'rearm': { // new bombs, at the nearest airfield
      let b = S.byId.get(o.b); if (!b || b.hp <= 0 || !works(b)) { b = strip(S, u); if (!b) { const P = S.players[u.p]; if (S.tick - (P.nostrip ?? -9999) > 600) { P.nostrip = S.tick; S.events.push({ k: 'nostrip', p: u.p, x: u.x, y: u.y }); } next(S, u); break; } o.b = b.id; o.n = 0; }
      if (!goTo(S, u, b.tx + 1, b.ty + 1, b.size - 2, b.size - 2, 0)) break; act(S, u, 'idle'); u.stuck = 0; u.hp = Math.min(st.hp, u.hp + st.hp * 0.0015); if (++o.n < REARM && !S.players[u.p].quick) break; u.spent = 0; if (o.then) { u.order = o.then; u.way = null; } else next(S, u); break;
    }
    case 'dock': { const b = S.byId.get(o.b); if (!u.taking || !b || b.hp <= 0) { next(S, u); break; } if (u.taking.at) { next(S, u); break; } if (!goTo(S, u, b.tx, b.ty, b.size, b.size, u.r + 0.8) && u.stuck > 260) next(S, u); break; }
    case 'salvo': { // to where the small nukes reach from, up, and the count begins
      const dx = o.x - u.x, dy = o.y - u.y; if (!u.armed || S.truce || S.players[u.p].revolt) { next(S, u); break; } if (dx * dx + dy * dy <= SIX.range * SIX.range) { u.order = { k: 'idle' }; u.way = null; u.stuck = 0; u.loud = S.tick; u.under = false; const l = Math.sqrt(dx * dx + dy * dy) || 1; u.dx = dx / l; u.dy = dy / l; begin(S, u, o.x, o.y); break; }
      if (!u.shore) u.shore = shoreSpot(S, o.x, o.y, SIX.range - 1); if (!u.shore || u.stuck > 200) { u.shore = null; S.events.push({ k: 'toofar', p: u.p, x: u.x, y: u.y }); next(S, u); break; } goTo(S, u, u.shore[0], u.shore[1], 1, 1, 0.4) && (u.stuck += 8); break;
    }
    case 'guard': { const t = S.byId.get(o.t); if (!t || t.hp <= 0 || t.in) { next(S, u); break; } if (st.atk && soldier(u) && u.stance !== 3 && (S.tick + u.id) % 7 === 0) { const f = seek(S, u, eager(u, st), false); if (f && (!t.unit || gap(t, f) < 7)) { u.queue.unshift({ ...o }); u.order = { k: 'attack', t: f.id, onward: true, from: [u.x, u.y] }; break; } } const d = gap(u, t); if (d > 1.8 + (u.id % 5) * 0.25) { if (t.unit) goTo(S, u, t.x | 0, t.y | 0, 1, 1, 1.2); else goTo(S, u, t.tx, t.ty, t.size, t.size, 1.2); } else act(S, u, 'idle'); u.stuck = 0; break; }
    case 'shell': { const dx = o.x - u.x, dy = o.y - u.y, d = Math.sqrt(dx * dx + dy * dy); if (st.bombs) { u.stuck = 0; if (d > 0.4) walk(S, u, o.x, o.y); else if (u.cd <= 0) { if (empty(u, st)) u.order = { k: 'rearm', b: 0, n: 0, then: null }; else drop(S, u, st, null, o.x, o.y); } break; } if (d > st.range) { goTo(S, u, o.x | 0, o.y | 0, 1, 1, Math.max(0.5, st.range - 1.5)); if (u.stuck > 200) next(S, u); break; } if (st.min && d < st.min) { next(S, u); break; } u.dx = dx / (d || 1); u.dy = dy / (d || 1); u.stuck = 0; if (st.packs && u.up < st.packs) { u.up++; act(S, u, 'idle'); break; } if (u.cd <= 0) { u.cd = Math.round(st.rate * TPS); u.act = 'hit'; u.actAt = S.tick; loose(S, u, st, null, o.x, o.y); S.events.push({ k: 'shoot', id: u.id, kind: firesOf(st), x: u.x, y: u.y }); } else if (u.act !== 'hit' || S.tick - u.actAt > 14) act(S, u, 'ready'); break; }
    case 'move': case 'amove': {
      if (o.k === 'amove' && st.atk && soldier(u) && u.stance !== 3 && (S.tick + u.id) % 6 === 0) { const t = seek(S, u, eager(u, st), true); if (t) { u.queue.unshift({ ...o }); u.order = { k: 'attack', t: t.id, onward: true, from: [u.x, u.y] }; break; } }
      const dx = o.x - u.x, dy = o.y - u.y, q = dx * dx + dy * dy; if (q < 0.03 || (u.stuck > 24 && q < 9) || u.stuck > 160) { if (o.back) { const [x, y] = o.back; u.stuck = 0; u.way = null; u.order = { ...o, x, y, fx: x | 0, fy: y | 0, back: [o.x, o.y] }; } else next(S, u); break; }
      const bx = u.x, by = u.y; if (q < 14 && S.paths.clear(u.x, u.y, o.x, o.y, side(S, u))) walk(S, u, o.x, o.y); else goTo(S, u, o.fx, o.fy, 1, 1, 0.1) && (u.stuck += 8); const mx = u.x - bx, my = u.y - by; u.stuck = mx * mx + my * my < 1e-5 ? u.stuck + 1 : Math.max(0, u.stuck - 1); break;
    }
    case 'attack': { // home: chosen while standing there; onward: chosen on the way; neither: ordered by the player
      const t = S.byId.get(o.t), self = soldier(u) && (o.home || o.onward), r = eager(u, st); if (self && !r) { next(S, u); break; } if (!t || t.hp <= 0 || t.in || (safe(t) && (self || !soldier(u))) /* closed doors only when told to */ || !reaches(st, t) || hidden(S, t, u.p) || (!foes(S, u.p, t.p) && u.cls !== 'beast')) { const n = soldier(u) && r && !u.queue.length && !o.home ? seek(S, u, r, false) : null; if (n) u.order = { k: 'attack', t: n.id, home: [u.x, u.y] }; else if (o.home && !u.queue.length) u.order = { k: 'move', x: o.home[0], y: o.home[1], fx: o.home[0] | 0, fy: o.home[1] | 0 }; else next(S, u); break; }
      if (o.home) { const dx = u.x - o.home[0], dy = u.y - o.home[1]; if (dx * dx + dy * dy > (o.leash || (u.stance === 1 ? 20 : 81))) { u.order = { k: 'move', x: o.home[0], y: o.home[1], fx: o.home[0] | 0, fy: o.home[1] | 0 }; break; } }
      if (o.from && u.stance === 1) { const dx = u.x - o.from[0], dy = u.y - o.from[1]; if (dx * dx + dy * dy > 20) { u.order = { k: 'move', x: o.from[0], y: o.from[1], fx: o.from[0] | 0, fy: o.from[1] | 0 }; break; } } /* back to the road first */ if (self && u.hold && gap(u, t) > r + 0.1) { next(S, u); break; }
      if ((o.home || o.onward) && (S.tick + u.id) % 16 === 0 && gap(u, t) > arm(st) + 1) { const n = seek(S, u, r, !!o.onward); if (n) o.t = n.id; } attack(S, u, st, t); if (u.stuck > 200) next(S, u); break;
    }
    case 'gather': {
      const gone = S.nodeK[o.i] !== o.kind, shut = !gone && (u.way ? u.stuck > 90 : u.stuck > 12); if (gone || shut) { const i = pick(S, u, o.kind, o.kind === K.TREE || u.sea ? 30 : 14, { not: o.i }); u.stuck = 0; if (i < 0) { if (gone || !u.way) instead(S, u, o.kind); break; } o.i = claim(S, u, i); o.there = false; u.way = null; } /* used up, or no way there */
      const x = o.i % S.N, y = (o.i - x) / S.N, res = NODE_RES[o.kind]; if (!goTo(S, u, x, y, 1, 1, u.r + 0.2)) break; u.stuck = 0;
      if (!o.there) { o.there = true; if ((busy(S).get(o.i) || 0) > 1) { const i = pick(S, u, o.kind, CROWD[o.kind] * 3, { home: 0 }); if (i >= 0 && i !== o.i) { o.i = claim(S, u, i); u.way = null; break; } } } /* somebody is at it already: the nearest that is free */ u.dx = x + 0.5 - u.x; u.dy = y + 0.5 - u.y; const b = u.loadRes === res ? u.load : 0, full = take(S, u, st, res, NODE_RATE[o.kind]); S.nodeA[o.i] -= u.load - b;
      if (S.nodeA[o.i] <= 0) { S.nodeK[o.i] = 0; S.nodeA[o.i] = 0; S.loose++; S.events.push({ k: 'node', i: o.i, x, y }); } if (full) u.order = { k: 'drop', then: { ...o, there: false } }; break;
    }
    case 'farm': {
      const b = S.byId.get(o.b); if (!b || b.hp <= 0) { const f = freeField(S, u, 14); if (f) { f.worker = u.id; o.b = f.id; } else next(S, u); break; } if (b.worker !== u.id) { const w = S.byId.get(b.worker); if (w && w.order.b === b.id && w !== u) { const f = freeField(S, u, 14); if (f) { f.worker = u.id; o.b = f.id; } else next(S, u); break; } b.worker = u.id; }
      const q = ((S.tick / 160 | 0) + b.id) % 4, gx = b.x + (q === 1 || q === 2 ? 0.8 : -0.8), gy = b.y + (q > 1 ? 0.8 : -0.8), dx = gx - u.x, dy = gy - u.y; if (rectGap(u.x, u.y, b.tx, b.ty, 3, 3) > (u.sea ? 0.5 : 0)) { if (!goTo(S, u, b.tx + 1, b.ty + 1, 1, 1, 0.3) && u.stuck > 260) next(S, u); break; } u.stuck = 0; if (dx * dx + dy * dy > 0.1) walk(S, u, gx, gy);
      const e = stat(S, u.p, 'eco'), y = u.sea ? 0.72 : !S.harsh ? 1 : S.season === 3 ? FIELD_YIELD[3] + e.winter : FIELD_YIELD[S.season], P = S.players[u.p]; if (b.left <= 0) { const c = costOf(S, u.p, b.type)[1]; if (P.res[1] < c) { act(S, u, 'idle'); if (!b.fallow) { b.fallow = true; S.events.push({ k: 'fallow', p: u.p, x: b.x, y: b.y }); } break; } P.res[1] -= c; b.left = u.sea ? TRAP : e.harvest; b.fallow = false; } const had = u.loadRes === 0 ? u.load : 0, full = take(S, u, st, 0, y * e.field); b.left -= u.load - had; if (full) u.order = { k: 'drop', then: { ...o } }; break;
    }
    case 'drop': {
      if (u.load <= 0) { o.then ? (u.order = o.then) : next(S, u); break; } const b = dropFor(S, u, u.loadRes); if (!b) { if (dropFor(S, u, u.loadRes, true)) { act(S, u, 'idle'); u.stuck = 0; u.way = null; } /* waits until somebody opens again */ else next(S, u); break; } if (!goTo(S, u, b.tx, b.ty, b.size, b.size, u.r + 0.22)) { if (u.stuck > 260) next(S, u); break; }
      const P = S.players[u.p], got = u.load * workOf(S, P); P.res[u.loadRes] += got; P.tally.gathered += got; u.load = 0; u.stuck = 0; u.way = null; o.then ? (u.order = o.then) : next(S, u); break;
    }
    case 'build': {
      const b = S.byId.get(o.b), full = b && stat(S, b.p, b.type).hp; if (b && b.done && !works(b)) { next(S, u); break; } if (!b || b.hp <= 0 || (b.done && b.hp >= full)) { b && b.hp > 0 ? afterBuild(S, u, b) : next(S, u); break; } const flat = BUILDINGS[b.type].flat;
      const reach = b.type === 'railbridge' ? RAIL.span : 0; /* built out from the bank */ if (!goTo(S, u, b.tx - reach, b.ty - reach, b.size + reach * 2, b.size + reach * 2, u.r + (flat ? 0.05 : 0.22))) { if (u.stuck > 260) { if (!b.done && S.tick - (b.cut ?? -999) > 400) { b.cut = S.tick; S.events.push({ k: 'noway', p: u.p, x: b.x, y: b.y }); } next(S, u); } break; } act(S, u, 'work'); u.dx = b.x - u.x; u.dy = b.y - u.y; const e = stat(S, u.p, 'eco'), v = (S.players[u.p].quick ? 25 : 1) * (b.hands++ ? 0.5 : 1) * e.build / (timeOf(S, b.p, b.type) * TPS);
      if (b.done) { const P = S.players[u.p]; if (P.res[1] <= 0) break; P.res[1] = Math.max(0, P.res[1] - v * 40); b.hp = Math.min(full, b.hp + full * v); break; }
      b.progress += v; b.hp = Math.min(full, b.hp + full * 0.92 * v); if (b.progress >= 1) { b.done = true; b.progress = 1; S.events.push({ k: 'built', id: b.id, p: b.p, type: b.type, x: b.x, y: b.y }); if (b.type === 'beacon') { b.lit = S.tick; S.events.push({ k: 'beacon', p: b.p, x: b.x, y: b.y }); } afterBuild(S, u, b); } break;
    }
    case 'fix': {
      const t = S.byId.get(o.t), full = t && stat(S, t.p, t.type).hp; if (!t || t.hp <= 0 || t.hp >= full || t.in) { next(S, u); break; } if (gap(u, t) > 0.6 && !goTo(S, u, t.x | 0, t.y | 0, 1, 1, u.r + t.r + (t.sea ? 1.1 : 0.4))) { if (u.stuck > 200) next(S, u); break; }
      act(S, u, 'work'); u.stuck = 0; u.dx = t.x - u.x; u.dy = t.y - u.y; const P = S.players[u.p]; if (P.res[1] < 0.1) break; P.res[1] -= 0.05; t.hp = Math.min(full, t.hp + full / (40 * TPS)); break;
    }
    default: next(S, u);
  }
  if (!u.up) spread(S, u);
}
/** An own sheep nearby that nobody has slaughtered yet. */
function herd(S, u, r) { let best = null, bd = r; for (const e of S.ents) if (e.type === 'sheep' && e.p === u.p && e.hp > 0) { const d = gap(u, e); if (d < bd) { bd = d; best = e; } } return best; }
export function warm(S, u) { for (const w of S.fires) if (S.players[w.p].team === S.players[u.p].team) { const dx = w.x - u.x, dy = w.y - u.y; if (dx * dx + dy * dy < w.r * w.r) return true; } return false; }

function updateBuilding(S, b) {
  b.hands = 0; if (!b.done) return; const st = stat(S, b.p, b.type), P = S.players[b.p]; if (st.aged && b.era !== st.tier) { b.hp *= AGED[st.tier][0] / AGED[b.era][0]; b.era = st.tier; } const open = selfCare(S, b, st); if (b.cd > 0) b.cd--; if (b.aim) ready(S, b); if ((S.tick + b.id) % TPS === 0 && b.hp < st.hp && S.tick - (b.hitAt ?? -999) > 200 && stat(S, b.p, 'eco').grow) b.hp = Math.min(st.hp, b.hp + st.hp * 0.004);
  if (st.atk && open && b.cd <= 0 && (S.tick + b.id) % 5 === 0) { const t = seek(S, b, st.range, false); if (t) { strike(S, b, st, t); if (b.guests) { let n = 0; for (const i of b.guests) if (SHOOTER[S.byId.get(i)?.cls]) n++; const own = st.volley || 0; n = own + Math.min(n, stat(S, b.p, 'eco').arrows); for (let i = 0; i < n; i++) loose(S, b, st, t, t.x, t.y, i < own ? 1 : 0.7, 1 + i * 2); } } }
  if (b.relics && S.tick % TPS === 0) { P.res[3] += 0.5 * b.relics; P.tally.gathered += 0.5 * b.relics; }
  const q = b.queue[0]; if (!q || !open || P.revolt) return; if (q.left > 0) { const e = stat(S, b.p, 'eco'); q.left -= P.quick ? 40 : q.nuke ? 1 : q.tech ? e.study : q.type === 'settler' ? e.settler * (P.techs.drill ? 1 : 1) : e.train; if (q.left > 0) return; }
  if (q.nuke) { b.queue.shift(); b.armed = q.nuke; S.events.push({ k: 'armed', p: b.p, id: b.id, x: b.x, y: b.y }); return; }
  if (q.tech) { b.queue.shift(); if (q.tech === 'charter') { P.charter++; P.advancing = false; S.events.push({ k: 'charter', p: b.p, charter: P.charter, x: b.x, y: b.y }); return; } P.techs[q.tech] = true; P['doing_' + q.tech] = false; const old = P.stats; P.stats = {}; for (const e of S.ents) if (e.p === b.p && old[e.type]) { const n = stat(S, e.p, e.type).hp, o = old[e.type].hp; if (n !== o) e.hp *= n / o; } S.events.push({ k: 'studied', p: b.p, tech: q.tech }); return; }
  if (P.pop + UNITS[q.type].pop > P.cap) { b.blocked = true; return; } b.blocked = false; b.queue.shift();
  const spot = doorway(S, b, medium(UNITS[q.type], P.team)), u = addUnit(S, b.p, q.type, spot[0], spot[1]); P.pop += UNITS[q.type].pop; S.events.push({ k: 'trained', p: b.p, type: q.type, id: u.id, x: u.x, y: u.y }); if (b.rally) { if (b.rally.id === b.id) goIn(S, u, b); else order(S, [u], b.rally); }
}
function doorway(S, b, team, strict = false) {
  const tx = b.rally ? b.rally.x : b.x, ty = b.rally ? b.rally.y : b.y + 9; let best = [b.x, b.ty + b.size + 0.5], bd = 1e9;
  for (let r = 1; r < 4 && bd === 1e9; r++) for (let j = b.ty - r; j < b.ty + b.size + r; j++) for (let i = b.tx - r; i < b.tx + b.size + r; i++) { if (i > b.tx - r && i < b.tx + b.size + r - 1 && j > b.ty - r && j < b.ty + b.size + r - 1) continue; if (!S.paths.open(i, j, team)) continue; const dx = i + 0.5 - tx, dy = j + 0.5 - ty, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = [i + 0.5, j + 0.5]; } } return strict && bd === 1e9 ? null : best;
}

// ── orders ──────────────────────────────────────────────────────────────────────────────────────
function order(S, us, c) {
  const give = (u, o) => { if (c.add && u.order.k !== 'idle') { if (u.queue.length < 24) u.queue.push(o); } else { u.queue.length = 0; u.order = o; u.way = null; u.stuck = 0; } };
  let t = c.id ? S.byId.get(c.id) : null; BUSY.delete(S); if (t && us[0] && hidden(S, t, us[0].p)) t = null;
  if (t && t.hp > 0) {
    for (const u of us) {
      if (u.cls === 'cart' && t.type === (u.sea ? 'harbour' : 'market') && t.p !== u.p && t.done) { let h = null, hd = 1e9; for (const m of S.ents) if (m.type === t.type && m.p === u.p && m.done && m.hp > 0) { const d = gap(u, m); if (d < hd) { hd = d; h = m; } } if (h) give(u, { k: 'haul', m: t.id, h: h.id, back: false, got: 0, who: t.p, x: t.x, y: t.y }); continue; }
      if (u.order.k === 'haul' && t.type === (u.sea ? 'harbour' : 'market') && t.p === u.p && t.done) { u.order.h = t.id; u.way = null; continue; } /* from now on they bring it here */
      if (foes(S, u.p, t.p)) { if (u.cls === 'friar') { if (t.unit && (t.cls !== 'friar' || stat(S, u.p, 'eco').atone) ? !UNITS[t.type].engine && !t.sea || stat(S, u.p, 'eco').mercy : t.unit || (stat(S, u.p, 'eco').mercy && !BUILDINGS[t.type].wall && !['hall', 'keep', 'beacon', 'field'].includes(t.type))) give(u, { k: 'sway', t: t.id }); } else if (stat(S, u.p, u.type).atk && reaches(stat(S, u.p, u.type), t)) give(u, { k: 'attack', t: t.id }); }
      else if (t === u) continue;
      else if (t.cls === 'beast') { if (u.cls === 'folk' && (t.p < 0 || t.p === u.p)) give(u, { k: 'hunt', t: t.id }); else give(u, { k: 'move', x: t.x, y: t.y, fx: t.x | 0, fy: t.y | 0 }); }
      else if (c.guard) give(u, { k: 'guard', t: t.id });
      else if (c.enter && mayEnter(S, u, t)) give(u, { k: 'enter', b: t.id });
      else if (u.type === 'fishboat' && t.type === 'fishtrap' && t.p === u.p) { if (!t.done || t.hp < stat(S, t.p, t.type).hp) give(u, { k: 'build', b: t.id }); else { const w = S.byId.get(t.worker), f = w && w !== u && w.order.b === t.id ? freeField(S, u, 14) : t; if (f) { f.worker = u.id; give(u, { k: 'farm', b: f.id }); } } }
      else if (u.cls === 'folk' && t.unit && t.p === u.p && (UNITS[t.type].engine || t.sea) && t.hp < stat(S, t.p, t.type).hp && !c.enter) give(u, { k: 'fix', t: t.id });
      else if (u.type === 'fishboat' && t.type === 'harbour') give(u, u.load > 0 ? { k: 'drop', then: u.order.k === 'gather' ? u.order : null } : { k: 'move', x: t.x, y: t.y, fx: t.x | 0, fy: t.y | 0 });
      else if (u.cls !== 'folk' && mayEnter(S, u, t) && (t.unit ? t.sea : t.type !== 'hall') && (roomIn(S, t) > 0 || (u.relic && t.type === 'abbey'))) give(u, { k: 'enter', b: t.id });
      else if (u.cls === 'folk' && t.sea && mayEnter(S, u, t)) give(u, { k: 'enter', b: t.id });
      else if (!t.unit && u.cls === 'folk' && t.p === u.p) { if (t.type === 'field' && t.done) { const w = S.byId.get(t.worker), f = w && w !== u && w.order.b === t.id ? freeField(S, u, 14) : t; if (f) { f.worker = u.id; give(u, { k: 'farm', b: f.id }); } } else if (!t.done || t.hp < stat(S, t.p, t.type).hp) give(u, { k: 'build', b: t.id }); else if (u.load > 0 && BUILDINGS[t.type].drop?.includes(u.loadRes)) give(u, { k: 'drop', then: ['gather', 'farm'].includes(u.order.k) ? u.order : null }); else if (t.type !== 'hall' && mayEnter(S, u, t) && roomIn(S, t) > 0) give(u, { k: 'enter', b: t.id }); else give(u, { k: 'move', x: t.x, y: t.ty + t.size + 0.6, fx: t.x | 0, fy: Math.min(S.N - 1, t.ty + t.size) }); }
      else give(u, { k: 'move', x: t.x, y: t.y + (t.unit ? 0.8 : t.size / 2 + 0.6), fx: t.x | 0, fy: Math.min(S.N - 1, (t.y + (t.unit ? 0.8 : t.size / 2 + 0.6)) | 0) });
    } return;
  }
  const x = Math.min(S.N - 0.5, Math.max(0.5, c.x)), y = Math.min(S.N - 0.5, Math.max(0.5, c.y)), i = (y | 0) * S.N + (x | 0), kind = S.nodeK[i], folk = kind ? us.filter((u) => u.cls === 'folk' || (u.type === 'fishboat' && kind === K.FISH)) : [];
  if (c.shell) { us = us.filter((u) => { if (!lobs(u)) return true; give(u, { k: 'shell', x, y }); return false; }); if (!us.length) return; }
  const monk = us.find((u) => u.cls === 'friar' && !u.relic), relic = monk && S.relics.find((r) => !r.by && !r.in && (r.x - x) * (r.x - x) + (r.y - y) * (r.y - y) < 1.3); if (relic) { give(monk, { k: 'fetch', r: relic.id }); us = us.filter((u) => u !== monk); if (!us.length) return; }
  if (folk.length > 1) folk.sort((p, q) => (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y) - (q.x - x) * (q.x - x) - (q.y - y) * (q.y - y) || p.id - q.id); for (const u of folk) give(u, lighten(S, u, NODE_RES[kind], { k: 'gather', i: claim(S, u, share(S, u, i, kind)), kind })); const others = us.filter((u) => !folk.includes(u)); for (const rest of [others.filter((u) => !u.sea && !u.air), others.filter((u) => u.sea), others.filter((u) => u.air)]) if (rest.length) march(S, rest, c, x, y, give);
}
/** Puts a group into its formation around a point. form: 0 line, 1 block, 2 loose, 3 two wings. */
function march(S, rest, c, x, y, give) {
  let gx = x | 0, gy = y | 0; const team = side(S, rest[0]), form = c.form || 0, room = form === 2 ? 1.75 : rest[0].sea ? 1.7 : rest.some((u) => u.r > 0.65) ? 1.8 : rest.some((u) => u.air || u.r > 0.5) ? 1.5 : 1; if (!S.paths.open(gx, gy, team)) { let bd = 1e9; for (let r = 1; r < 14 && bd === 1e9; r++) for (let q = -r; q <= r; q++) for (let p = -r; p <= r; p++) { if (Math.max(Math.abs(p), Math.abs(q)) !== r || !S.paths.open((x | 0) + p, (y | 0) + q, team)) continue; const d = p * p + q * q; if (d < bd) { bd = d; gx = (x | 0) + p; gy = (y | 0) + q; } } }
  const cx = gx === (x | 0) && gy === (y | 0) ? x : gx + 0.5, cy = gx === (x | 0) && gy === (y | 0) ? y : gy + 0.5, n = rest.length, wide = Math.ceil(Math.sqrt(n * (form === 1 ? 1 : form === 3 ? 3.2 : 1.6)));
  // Shields in front, bows behind, engines last; the front looks the way they march.
  let mx = 0, my = 0; for (const u of rest) { mx += u.x / n; my += u.y / n; } let fx = cx - mx, fy = cy - my; const l = Math.sqrt(fx * fx + fy * fy); if (l > 1) { fx /= l; fy /= l; } else { fx = 0; fy = 1; }
  let slow = 99; if (n > 1) for (const u of rest) if (!UNITS[u.type].engine) slow = Math.min(slow, stat(S, u.p, u.type).speed); if (slow === 99) slow = 0;
  const rank = { guard: 0, foot: 1, heavy: 1, camel: 1, rider: 2, folk: 3, blast: 3, skirm: 3.5, bow: 4, gun: 4, mount: 4.5, bolt: 5, mango: 5.5, cannon: 6, engine: 5, ram: 0, stone: 6, burster: 1, sub: 2, cart: 6, friar: 5, crown: 7, beast: 3, ship: 0, burner: 0, boat: 2, armour: 0, rifle: 1, grenade: 1.5, raid: 2, carrier: 2.5, sharp: 4, howitzer: 6, air: 3, capital: 1 }; rest.sort((p, q) => rank[p.cls] - rank[q.cls] || p.id - q.id);
  rest.forEach((u, k) => { const row = k / wide | 0, inRow = Math.min(wide, n - row * wide), col = k % wide - (inRow - 1) / 2, across = (col * 0.82 + (form === 3 && inRow > 1 ? (col < 0 ? -1.6 : 1.6) : 0)) * room, back = (row - (Math.ceil(n / wide) - 1) / 2) * 0.9 * room; let ox = cx - fy * across - fx * back, oy = cy + fx * across - fy * back; if (!S.paths.open(ox | 0, oy | 0, team)) { ox = cx; oy = cy; } const o = { k: c.amove || c.patrol ? 'amove' : 'move', x: ox, y: oy, fx: gx, fy: gy }; if (slow && !UNITS[u.type].engine) o.v = slow; if (c.patrol) o.back = [u.x, u.y]; give(u, o); });
}
function sit(S, P, ai, afk) {
  const had = !!P.ai; P.ai = ai; P.afk = afk; if (had === !!ai) return true; P.mind = null; if (ai) P.calm = S.tick + 1200;
  for (const u of S.ents) if (u.unit && u.p === P.id) { if (ai) { if (u.stance) { u.was = u.stance; u.stance = 0; u.hold = false; } } else if (u.was) { u.stance = u.was; u.hold = u.was === 2; delete u.was; } } return true;
}
export function apply(S, c) {
  if (c.k === 'look') { S.ver++; return true; } // somebody comes to watch: a picture of the match is taken, and every device forgets its remembered ways at this very moment (net/snap.js)
  if (c.k === 'god') return !S.over && god(S, c);
  const P = S.players[c.p]; if (!P || !P.alive || S.over) return false; const mine = (ids) => (Array.isArray(ids) ? ids : []).slice(0, 200).map((i) => S.byId.get(i)).filter((e) => e && e.p === c.p && e.hp > 0), b = c.b ? S.byId.get(c.b) : null, own = b && b.p === c.p && !b.unit && b.hp > 0;
  switch (c.k) {
    case 'go': { const us = mine(c.ids).filter((u) => u.unit && !u.in); if (us.length && Number.isFinite(c.x ?? 0) && Number.isFinite(c.y ?? 0) && (c.id || c.x != null)) order(S, us, c); return us.length > 0; }
    case 'stop': for (const u of mine(c.ids)) if (u.unit) { u.queue.length = 0; u.order = { k: 'idle' }; act(S, u, 'idle'); } else if (u.sky === 2) u.to = null; return true;
    case 'hold': for (const u of mine(c.ids)) if (u.unit) { u.hold = !!c.on; u.stance = c.on ? 2 : 0; } return true;
    case 'dive': { let any = false; for (const u of mine(c.ids)) if (UNITS[u.type].dives) { any = true; u.surf = !c.on; if (u.surf) u.under = false; } return any; }
    case 'stance': if (![0, 1, 2, 3].includes(c.v)) return false; for (const u of mine(c.ids)) if (soldier(u)) { u.stance = c.v; u.hold = c.v === 2; if (c.v === 3) { const fight = (q) => q.k === 'attack' || q.k === 'shell'; u.queue = u.queue.filter((q) => !fight(q)); if (fight(u.order)) next(S, u); } } return true; // peace: every fight ends at once, also one that was ordered
    case 'bell': return ring(S, P, !!c.on);
    case 'leave': { const h = S.byId.get(c.b); if (!h || h.hp <= 0 || !h.guests?.length || (!h.unit && !works(h))) return false; const own = h.guests.filter((i) => (h.p === c.p || S.byId.get(i)?.p === c.p) && (!Array.isArray(c.ids) || c.ids.includes(i))); return goOut(S, h, own) > 0; }
    // A place is marked for the others: for the own side, or for everybody (ui/chime.js). Computers of the same side come and help there (ai.js).
    case 'chime': { const x = Number(c.x), y = Number(c.y); if (!P.alive || !(x >= 0 && y >= 0 && x <= S.N && y <= S.N) || S.tick - (P.rang ?? -99) < 30) return false; P.rang = S.tick; for (const q of S.players) if (q !== P && q.ai && q.alive && q.team === P.team) q.call = { x, y, t: S.tick }; S.events.push({ k: 'chime', p: P.id, x, y, all: c.to === 'all' }); return true; }
    case 'gift': { const to = S.players[c.to], n = Math.floor(c.n); if (!to || c.to < 0 || to === P || !to.alive || to.team !== P.team || !(c.res >= 0 && c.res < 4) || (c.res | 0) !== c.res || !(n > 0) || P.res[c.res] < n || !S.ents.some((e) => e.type === 'market' && e.p === c.p && e.done && e.hp > 0)) return false; P.res[c.res] -= n; const got = Math.round(n * (1 - 0.25 * stat(S, c.p, 'eco').gift)); to.res[c.res] += got; S.events.push({ k: 'gift', p: c.to, from: c.p, res: c.res, n: got }); return true; }
    case 'build': {
      const d = BUILDINGS[c.type], us = mine(c.ids).filter((u) => (d?.afloat ? u.type === 'fishboat' : u.cls === 'folk') && !u.in); if (!d || !us.length || !allowed(S, c.p, c.type)) return false; const cost = costOf(S, c.p, c.type), spots = (d.wall || d.track) && Array.isArray(c.line) ? c.line.slice(0, d.track ? RAIL.most : 60) : [[c.x, c.y]]; let first = true; if (d.track) return lay(S, c, us, spots);
      for (const [x, y] of spots) { if (!Number.isInteger(x) || !Number.isInteger(y) || !canPay(P, cost) || !canPlace(S, c.p, c.type, x, y)) continue; pay(P, cost); if (d.gate) { const w = S.byId.get(S.at[y * S.N + x]); if (w) { S.ents.splice(S.ents.indexOf(w), 1); remove(S, w); } } const e = addBuilding(S, c.p, c.type, x, y); for (const u of us) { const o = { k: 'build', b: e.id }; if (first && !c.add) { const job = u.order.k === 'drop' ? u.order.then : u.order; u.queue.length = 0; u.order = o; u.way = null; u.stuck = 0; if (job && (job.k === 'gather' || job.k === 'farm') && !d.drop && !d.flat) u.queue.push(job); /* back to the old work afterwards */ } else if (u.queue.length < 64) u.queue.push(o); } first = false; } return !first;
    }
    case 'train': { if (!own || !b.done || b.queue.length >= 10) return false; const type = c.type === 'own' ? ownUnit(S, c.p) : c.type, d = UNITS[type]; if (!d || !allowed(S, c.p, type) || !BUILDINGS[b.type].trains?.includes(d.ownOf ? 'own' : type)) return false; const cost = costOf(S, c.p, type); if (!canPay(P, cost)) return false; pay(P, cost); const time = timeOf(S, c.p, type) * TPS; b.queue.push({ type, left: time, all: time, cost }); return true; }
    case 'study': { if (!own || !b.done || b.queue.length >= 10 || !BUILDINGS[b.type].techs?.includes(c.tech) || !allowed(S, c.p, c.tech)) return false; const cost = costOf(S, c.p, c.tech); if (!cost || !canPay(P, cost)) return false; pay(P, cost); const time = (c.tech === 'charter' ? CHARTERS[P.charter + 1] : TECHS[c.tech]).time * TPS; if (c.tech === 'charter') P.advancing = true; else P['doing_' + c.tech] = true; b.queue.push({ tech: c.tech, left: time, all: time, cost }); return true; }
    case 'cancel': { if (!own || !Number.isInteger(c.n)) return false; const q = b.queue[c.n]; if (!q) return false; b.queue.splice(c.n, 1); pay(P, q.cost, 1); if (q.nuke) P.nukes--; if (q.tech === 'charter') P.advancing = false; else if (q.tech) P['doing_' + q.tech] = false; return true; }
    case 'rally': if (!own) return false; b.rally = c.x == null ? null : { x: c.x, y: c.y, id: c.id || 0 }; return true;
    case 'raze': { const e = S.byId.get(c.id); if (!e || e.p !== c.p || (S.crown && e.type === 'regent')) return false; e.calm = e.hp > stat(S, e.p, e.type).hp * 0.5; if (!e.unit && !e.done) pay(P, costOf(S, c.p, e.type).map((v) => Math.round(v * (1 - e.progress))), 1); e.hp = 0; S.events.push({ k: e.unit ? 'die' : 'fall', id: e.id, p: e.p, type: e.type, x: e.x, y: e.y, dx: e.dx, dy: e.dy, size: e.size }); return true; }
    case 'trade': { const { give, get } = c; if (!(give >= 0 && give < 4 && get >= 0 && get < 4) || give === get || (give | 0) !== give || (get | 0) !== get || P.res[give] < 100 || !S.ents.some((e) => e.type === 'market' && e.p === c.p && e.done && e.hp > 0)) return false; const fee = feeFor(S, c.p, 0.3 * stat(S, c.p, 'eco').fee), k = S.price[give] / S.price[get] * (1 - fee); P.res[give] -= 100; P.res[get] += Math.round(100 * k); if (give < 3) S.price[give] = Math.max(0.2, S.price[give] - 0.03); if (get < 3) S.price[get] = Math.min(9, S.price[get] + 0.03); return true; /* gold itself has no price */ }
    case 'rule': return S.own && !S.tale ? press(S, P, c, HANDS) : false; // a button of a game type somebody made
    case 'reply': return reply(S, P, c, HANDS); case 'row': return row(S, P, c, HANDS); // what its code asks, and the lines of its window
    case 'lend': case 'borrow': case 'answer': case 'repay': return deal(S, P, c);
    case 'cheat': return S.cheats ? cheat(S, P, c) : false;
    case 'tale': return S.tale ? fate(S, c, TELLER) : false;
    // Only the server gives this order: a seat whose player went away is kept warm by the computer.
    // It takes no notice of how the soldiers were told to stand, and marches nowhere in the first minute; whoever comes back finds the old stances again.
    case 'seat': return sit(S, P, c.ai || null, c.afk ?? (c.ai ? 2 : 0));
    // The same by the player's own wish: away from the keyboard for a while, and back again.
    case 'afk': { if (P.bot || S.tale) return false; const way = !c.on ? 0 : c.ai ? 2 : 1; if (way === P.afk) return false; sit(S, P, way === 2 ? 'normal' : null, way); S.events.push({ k: 'afk', p: c.p, way }); return true; }
    case 'resign': P.alive = false; S.events.push({ k: 'defeat', p: c.p, resigned: true }); for (const e of S.ents) if (e.p === c.p) e.hp = 0; return true;
    default: return decree(S, P, c, mine);
  }
}

/** What a game type may do to the match (own.js). */
export const HANDS = Object.assign(tools, { apply, site, marketRate: (S) => marketRate(S), partners: (S, p) => partners(S, p), stat, addUnit, addBuilding, canPlace, order, soldier, smite, fall, health, score, open: (S, d, P, x, y) => S.paths.open(x, y, medium(d, P.team)) });
const TELLER = { stat, addUnit, addBuilding, canPlace, farewell, remove, count, turn, open: (S, d, P, x, y) => S.paths.open(x, y, medium(d, P.team)) };
/** Help for trying things out, where the match allows it. what: goods (res -1 = all, n), age, techs, quick, units (type, n, x, y, to), finish, heal, hush, slay (id), win. */
/** Whoever runs the place steps in: such an order comes from the referee, never from a player. hush: nobody is told. */
function god(S, c) {
  const P = S.players[c.p] || null, n = S.events.length; let ok = false; if (c.what === 'strike') ok = smite(S, -1, c); else if (c.what === 'slay') ok = cheat(S, P || S.players[0], c); else if (!P?.alive) return false; else if (c.what === 'out') ok = apply(S, { k: 'resign', p: P.id }); else if (['goods', 'age', 'units', 'finish', 'heal', 'quick', 'win'].includes(c.what)) ok = cheat(S, P, { ...c, to: P.id });
  if (!ok) return false; for (let i = S.events.length - 1; i >= n; i--) if (S.events[i].k === 'cheat') S.events.splice(i, 1); S.events.push({ k: 'god', p: P ? P.id : -1, what: c.what, type: c.type || '', x: c.x, y: c.y, on: !!P?.quick, hush: !!c.hush }); return true;
}
/** Out of the clear sky: a nuclear missile or a thermobaric bomb, exactly there. */
function smite(S, p, c) {
  if (!Number.isFinite(c.x) || !Number.isFinite(c.y) || c.x < 0 || c.y < 0 || c.x >= S.N || c.y >= S.N) return false; if (c.type === 'nuke') { if (S.nukes.length >= 12) return false; heaven(S, p, c.x, c.y); return true; }
  if (c.type !== 'thermo' || S.shots.filter((s) => s.sky).length >= 12) return false; S.shots.push({ id: S.nextId++, p, by: 0, byType: 'bomber', t: 0, sky: true, x0: Math.max(0, c.x - 3), y0: Math.max(0, c.y - 2), x1: c.x, y1: c.y, at: S.tick, end: S.tick + FALL, kind: 'thermo', hp: 1, f: 1 }); return true;
}
function cheat(S, P, c) {
  const again = () => { const old = P.stats; P.stats = {}; for (const e of S.ents) if (e.p === P.id && old[e.type]) { const n = stat(S, e.p, e.type).hp, o = old[e.type].hp; if (n !== o) e.hp *= n / o; } };
  switch (c.what) {
    case 'goods': { const n = Math.max(0, Math.min(1e6, c.n | 0)); for (let i = 0; i < 4; i++) if (c.res === i || c.res === -1) P.res[i] += n; break; }
    case 'age': { const to = Math.max(1, Math.min(S.last, c.n ? c.n | 0 : P.charter + 1)); if (to === P.charter) return false; for (const b of S.ents) if (!b.unit && b.p === P.id) b.queue = b.queue.filter((q) => q.tech !== 'charter'); P.advancing = false; P.charter = to; const h = S.ents.find((e) => e.p === P.id && e.type === 'hall') || S.starts[P.id]; S.events.push({ k: 'charter', p: P.id, charter: to, x: h.x, y: h.y }); break; }
    case 'techs': for (let r = 0; r < 8; r++) for (const t of Object.keys(TECHS)) if (!why(S, P.id, t)) P.techs[t] = true; again(); break;
    case 'quick': P.quick = !P.quick; break;
    case 'units': { const d = UNITS[c.type], to = S.players[c.to ?? P.id]; if (!d || !to || !Number.isFinite(c.x) || !Number.isFinite(c.y)) return false; let left = Math.max(1, Math.min(60, c.n | 0)); for (let r = 0; r < 14 && left; r++) for (let j = -r; j <= r && left; j++) for (let i = -r; i <= r && left; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const x = c.x + i * 0.9, y = c.y + j * 0.9; if (x < 1 || y < 1 || x > S.N - 1 || y > S.N - 1 || !S.paths.open(x | 0, y | 0, medium(d, to.team))) continue; addUnit(S, to.id, c.type, x, y); left--; } break; }
    case 'house': { /* a finished building at the nearest place with room, and a way left around it */
      const d = BUILDINGS[c.type], to = S.players[c.to ?? P.id]; if (!d || !to || !Number.isFinite(c.x) || !Number.isFinite(c.y)) return false; const n = d.size, a = d.wall || d.gate ? 0 : 1, cx = (c.x - n / 2) | 0, cy = (c.y - n / 2) | 0; let at = null;
      for (let r = 0; r < 26 && !at; r++) for (let j = -r; j <= r && !at; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const x = cx + i, y = cy + j; if (!canPlace(S, to.id, c.type, x, y)) continue; let free = true; for (let v = y - a; v < y + n + a && free; v++) for (let u = x - a; u < x + n + a; u++) if (S.at[v * S.N + u]) { free = false; break; } if (free) { at = [x, y]; break; } }
      if (!at) return false; const b = addBuilding(S, to.id, c.type, at[0], at[1], true); if (b.type === 'beacon') b.lit = S.tick; S.events.push({ k: 'built', id: b.id, p: b.p, type: b.type, x: b.x, y: b.y }); break; }
    case 'finish': for (const b of S.ents) if (!b.unit && b.p === P.id && !b.done) { b.done = true; b.progress = 1; b.hp = stat(S, b.p, b.type).hp; if (b.type === 'beacon') b.lit = S.tick; S.events.push({ k: 'built', id: b.id, p: b.p, type: b.type, x: b.x, y: b.y }); } break;
    case 'heal': for (const e of S.ents) if (e.p === P.id && e.hp > 0 && (e.unit || e.done)) { e.hp = stat(S, e.p, e.type).hp; e.faith = 1; } break;
    case 'strike': if (!smite(S, P.id, c)) return false; break;
    case 'hush': S.hush = !S.hush; break;
    case 'line': if (!LINES[c.line] || S.ents.some((b) => b.p === P.id && b.sky)) return false; P.chose = true; turn(S, P, c.line, true); break;
    case 'nuke': { let n = 0; for (const b of S.ents) if (b.type === 'missiles' && b.p === P.id && b.done && !b.armed) { b.armed = P.line; n++; } for (const u of S.ents) if (u.unit && u.p === P.id && !u.armed && u.type === 'submarine' && stat(S, P.id, u.type).six) { if (u.taking) { u.taking = null; pay(P, SIX.cost, 1); } u.armed = P.line; n++; } if (!n) return false; break; }
    case 'slay': { const e = S.byId.get(c.id); if (!e || e.hp <= 0) return false; e.hp = 0; S.events.push({ k: e.unit ? 'die' : 'fall', id: e.id, p: e.p, type: e.type, x: e.x, y: e.y, dx: e.dx, dy: e.dy, size: e.size }); break; }
    case 'win': for (const q of S.players) if (q.team !== P.team && q.alive) { q.alive = false; S.events.push({ k: 'defeat', p: q.id, resigned: true }); for (const e of S.ents) if (e.p === q.id) e.hp = 0; } break;
    default: return false;
  }
  count(S); S.events.push({ k: 'cheat', p: P.id, what: c.what, ...(c.what === 'strike' ? { type: c.type, x: c.x, y: c.y } : {}), n: c.n || 0, on: c.what === 'quick' ? P.quick : c.what === 'hush' ? S.hush : true }); return true;
}

// ── one step ────────────────────────────────────────────────────────────────────────────────────
export function step(S, commands = []) {
  S.events.length = 0; BUSY.delete(S); S.price ||= [1, 1, 1.3, 1]; if (S.tick % 600 === 0) for (let i = 0; i < 3; i++) S.price[i] += ((i === 2 ? 1.3 : 1) - S.price[i]) * 0.06;      // markets forget slowly
  if (S.over) { S.tick++; return S; }
  if (S.peace) { const left = S.peace - S.tick; if (left <= 0) { S.peace = 0; if (S.truce) { S.truce = false; S.events.push({ k: 'truce' }); } } else if (!S.tick || left === 60 * TPS) S.events.push({ k: 'peace', secs: left / TPS }); }
  const YEAR = S.cal.year, y = S.tick % YEAR; let season = 3; while (y < S.cal.from[season]) season--; if (S.tick && y === S.cal.from[season]) { S.season = season; S.year = (S.tick / YEAR | 0) + 1; if (S.truce && season === 0 && !S.own?.calm && !S.peace) { S.truce = false; S.events.push({ k: 'truce' }); } S.events.push({ k: 'season', season, year: S.year }); if (S.harsh && (season === 3) !== S.frozen) { S.frozen = season === 3; S.ver++; S.events.push({ k: S.frozen ? 'freeze' : 'thaw' }); } }
  if (S.harsh && y === S.cal.from[3] - WARN) S.events.push({ k: 'freezing' }); if (S.harsh && y === YEAR - WARN && S.tick) S.events.push({ k: 'thawing' });
  regrid(S); S.fires = []; for (const e of S.ents) { const w = (e.unit ? UNITS : BUILDINGS)[e.type].warm; if (w && (e.unit || e.done)) S.fires.push({ x: e.x, y: e.y, r: w, p: e.p }); }
  for (const c of commands) apply(S, c);
  for (const P of S.players) if (P.ai && P.alive && !S.hush && (S.tick + P.id * 5) % 20 === 0) think(S, P, (c) => apply(S, { ...c, p: P.id }));
  politics(S); credit(S); const all = S.ents.slice(); for (const e of all) { if (e.unit) { e.px = e.x; e.py = e.y; } } for (const e of all) if (!e.unit && e.hp > 0) updateBuilding(S, e); for (const e of all) if (e.unit && e.hp > 0) updateUnit(S, e);
  let n = 0; for (const s of S.shots) {
    if (S.tick < s.end) { S.shots[n++] = s; continue; } if (s.sky) { firestorm(S, s); continue; } const by = S.byId.get(s.by) || { p: s.p, id: 0, unit: false, hp: 0 }, st = stat(S, s.p, s.byType), t = S.byId.get(s.t); by.x ??= s.x0; by.y ??= s.y0;
    if (s.kind === 'thermo') thermobaric(S, by, s, st); else if (st.splash) { for (const o of near(S, s.x1, s.y1, st.splash + 0.6).slice()) if (foes(S, s.p, o.p)) { const dx = o.x - s.x1, dy = o.y - s.y1; if (dx * dx + dy * dy < (st.splash + o.r) * (st.splash + o.r)) hurt(S, by, s.byType, o, s.f); } else if (s.kind === 'mango' && !S.truce && o.p >= 0 && o.id !== s.by) { const dx = o.x - s.x1, dy = o.y - s.y1; if (dx * dx + dy * dy < st.splash * st.splash * 0.5) bruise(S, by, s.byType, o); } const b = t && !t.unit ? t : !s.t ? S.byId.get(S.at[(s.y1 | 0) * S.N + (s.x1 | 0)]) : null; if (b && foes(S, s.p, b.p)) hurt(S, by, s.byType, b, s.f); if (!s.t && (s.kind === 'stone' || s.kind === 'shell' || (s.kind === 'mango' && st.tier))) { const k = (s.y1 | 0) * S.N + (s.x1 | 0); if (S.nodeK[k] === K.TREE) { S.nodeK[k] = 0; S.nodeA[k] = 0; S.loose++; S.events.push({ k: 'node', i: k, x: s.x1 | 0, y: s.y1 | 0 }); } } S.events.push({ k: 'land', kind: s.kind, x: s.x1, y: s.y1 }); } else if (t && t.hp > 0) { const dx = t.x - s.x1, dy = t.y - s.y1, far = 0.2 + (t.r || 0); if (t.unit && dx * dx + dy * dy > far * far && s.kind !== 'torpedo' && !stat(S, s.p, 'eco').lead) S.events.push({ k: 'miss', x: s.x1, y: s.y1 }); else hurt(S, by, s.byType, t, s.f); if (s.kind === 'bolt') through(S, by, s, t); }
  } S.shots.length = n;
  if (S.ents.some((e) => e.hp <= 0)) { for (const e of S.ents) if (e.hp <= 0) farewell(S, e); const live = []; for (const e of S.ents) if (e.hp > 0) live.push(e); else remove(S, e); S.ents = live; }
  trains(S, (p) => stat(S, p, 'eco').haul); if (S.tick % 5 === 0) count(S); if (S.tick % 20 === 0 && S.tick) judge(S); if (S.own && !S.tale && !S.over) ownRules(S, HANDS); record(S, score); S.tick++; return S;
}
/** A thrown stone does not ask whose people stand there: your own feel half of it, but nobody is slain by friends. */
function bruise(S, by, type, o) { o.hp = Math.max(1, o.hp - stat(S, by.p, type).atk * 0.4 * (safe(o) ? DOORS.hit : 1)); o.hitAt = S.tick; }
/** A heavy bolt goes through the first and into those behind. */
function through(S, by, s, first) { const dx = s.x1 - s.x0, dy = s.y1 - s.y0, l = Math.sqrt(dx * dx + dy * dy) || 1, fx = dx / l, fy = dy / l; for (const o of near(S, s.x1 + fx, s.y1 + fy, 1.6).slice()) { if (o === first || !foes(S, s.p, o.p)) continue; const ax = o.x - s.x1, ay = o.y - s.y1, on = ax * fx + ay * fy, off = Math.abs(ax * fy - ay * fx); if (on > 0 && on < 2.2 && off < 0.3 + o.r) hurt(S, by, s.byType, o, s.f * 0.5); } }
/** What somebody leaves behind: the people inside, and the relics. */
function farewell(S, e) {
  if (isTrack(e)) broken(S, e);
  if (!e.unit) legacy(S, e);
  if (e.in) { const b = S.byId.get(e.in); if (b?.guests) { const i = b.guests.indexOf(e.id); if (i >= 0) b.guests.splice(i, 1); } }
  if (e.guests?.length) { if (e.sea) { for (const i of e.guests) { const u = S.byId.get(i); if (u && u.hp > 0) { u.hp = 0; S.players[u.p].tally.lost++; S.events.push({ k: 'drown', id: u.id, p: u.p, type: u.type, x: e.x, y: e.y }); } } e.guests.length = 0; } else { if (!e.unit) for (let j = e.ty; j < e.ty + e.size; j++) for (let i = e.tx; i < e.tx + e.size; i++) { const k = j * S.N + i; if (S.at[k] === e.id) S.solid[k] = 0; } for (const i of e.guests) { const u = S.byId.get(i); if (!u) continue; u.in = 0; u.x = u.px = e.x + ((i * 7) % 11 - 5) * 0.12; u.y = u.py = e.y + ((i * 5) % 11 - 5) * 0.12; if (u.job) { u.order = u.job; u.job = null; } } e.guests.length = 0; } }
  if (e.relic) { const r = S.relics[e.relic - 1]; r.by = 0; r.x = e.x; r.y = e.y; } if (e.relics) { let n = 0; for (const r of S.relics) if (r.in === e.id) { r.in = 0; r.x = e.x + (n % 3 - 1) * 0.9; r.y = e.y + (n / 3 | 0) * 0.9; n++; } }
}
/** How many seconds the truce still lasts; Infinity: until something in the game ends it. */
export const truceLeft = (S) => { if (!S.truce) return 0; const end = S.peace || S.own?.calm || 0; return end >= 1e9 ? Infinity : Math.max(0, end ? end - S.tick : S.cal.year - S.tick % S.cal.year) / TPS; };
/** One number for how a realm is doing. */
export function score(S, p) { const P = S.players[p]; let v = P.tally.gathered / 10 + P.tally.killed * 12 + P.tally.razed * 25 + P.charter * 100; for (const e of S.ents) if (e.p === p) { const c = (e.unit ? UNITS : BUILDINGS)[e.type].cost; v += (c[0] + c[1] + c[2] + c[3]) / 5 * (e.unit || e.done ? 1 : 0); } for (const t of Object.keys(P.techs)) if (TECHS[t]?.cost) v += 20; return Math.round(v); }
function judge(S) { if (S.tale) return; /* the story decides (tale.js) */ falls(S);
  if (S.truce) { for (const e of S.ents) if (e.type === 'beacon' && e.done) e.lit = S.tick; if (S.blessed) S.blessed.at = S.tick; } /* nobody can win by what nobody may take from them */
  const teams = [...new Set(S.players.filter((p) => p.alive).map((p) => p.team))]; if (S.own) { const all = new Set(S.players.map((p) => p.team)).size; if (all > 1 ? teams.length <= 1 : !teams.length) { S.over = { team: teams[0] ?? -1, how: 'last' }; S.events.push({ k: 'over', ...S.over }); return; } } else if (S.players.length > 1 && teams.length <= 1) { S.over = { team: teams[0] ?? -1, how: 'conquest' }; S.events.push({ k: 'over', ...S.over }); return; }
  if (S.rule.hold) { const m = S.N / 2, here = new Set(); for (const e of S.ents) if (soldier(e) && e.hp > 0 && (e.x - m) * (e.x - m) + (e.y - m) * (e.y - m) < 30) here.add(S.players[e.p].team); if (here.size === 1) { const t = [...here][0]; S.hold[t] = (S.hold[t] || 0) + (S.truce ? 0 : 1); S.holder = t; if (S.hold[t] >= S.rule.hold) { S.over = { team: t, how: 'fire' }; S.events.push({ k: 'over', ...S.over }); return; } } else S.holder = here.size ? -2 : -1; }
  const usual = S.rule.usual; if (S.relics.length && (!usual || usual.relics)) { let team = -9; for (const r of S.relics) { const b = r.in ? S.byId.get(r.in) : null, t = b ? S.players[b.p].team : -1; if (team === -9) team = t; else if (team !== t) team = -1; } if (team < 0) { if (S.blessed) S.blessed = null; } else if (S.blessed?.team !== team) { S.blessed = { team, at: S.tick }; S.events.push({ k: 'blessed', team }); } else if (S.tick - S.blessed.at >= S.cal.year * BLESSED) { S.over = { team, how: 'relics' }; S.events.push({ k: 'over', ...S.over }); return; } }
  if (usual && !usual.wonder) return; let w = null; for (const e of S.ents) if (e.type === 'beacon' && e.done && e.hp > 0 && S.players[e.p].alive && S.tick - e.lit >= S.cal.year && (!w || e.lit < w.lit)) w = e; /* only one that still stands, and of a realm that still stands */ if (w) { const e = w; S.over = { team: S.players[e.p].team, how: 'beacon' }; S.events.push({ k: 'over', ...S.over }); return; }
}
/** A number that two devices can compare to be sure they are in the same match. */
export function fingerprint(S) {
  let h = 2166136261; const mix = (v) => { h = Math.imul(h ^ (v | 0), 16777619); }; mix(S.tick); mix(S.rng.state); for (const P of S.players) { for (const r of P.res) mix(r * 256); mix(P.pop); mix(P.charter); mix(P.line.charCodeAt(0)); mix(P.revolt); mix(P.nukes); }
  if (S.own) mark(S, mix); mix(S.defcon); for (const m of S.nukes) { mix(m.id); mix(m.hx * 256); mix(m.hy * 256); } mix(S.poison.length); for (const l of S.loans || []) { mix(l.id); mix(l.owed); mix(l.left); mix(l.next); } for (const o of S.offers || []) mix(o.id); for (const l of S.lines) { mix(l.id); mix(l.s * 4096); mix(l.wait + (l.cut ? 7000 : 0)); }
  for (const e of S.ents) { mix(e.id); mix(e.x * 4096); mix(e.y * 4096); mix(e.hp * 256); if (!e.unit) mix(e.sky * 8 + e.hid); if (e.armed) mix(e.armed.charCodeAt(0)); if (e.aim) mix(e.aim.end); if (e.taking) mix(e.taking.left); if (e.spent) mix(e.spent); } return h >>> 0;
}
