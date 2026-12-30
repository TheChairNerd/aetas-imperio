// Governments and what they are good for. From the Industrial Age on every realm has one of three lines; changing it afterwards takes a revolution.
// In the Space Age the buildings themselves can do something: those of the free market fly, those of the social democrats mend, those of the communists
// go underground. The fourth thing in here is what the third one is afraid of: missiles, and the Defcon that keeps the blast doors open.
import { UNITS, BUILDINGS, TPS } from './data.js';
import { stat, canPlace, canPay, pay, goOut, gap, foes, soldier, shoreSpot } from './sim.js';
import { K } from './map.js';
import { clever as smart } from './temper.js';

export const LINES = {
  fm: { names: { 6: 'Free Market', 7: 'Democracy', 8: 'Techno-Feudalism' }, power: 'fly', can: 'Its buildings are ships. They take off, hover and settle down somewhere else.', but: 'In the air they neither train, study nor shoot.' },
  ws: { names: { 6: 'Social Democracy', 7: 'Welfare State', 8: 'Green Libertarianism' }, power: 'mend', can: 'Its buildings repair themselves, for nothing, a while after the last hit.', but: 'Whatever has collapsed is gone.' },
  co: { names: { 6: 'Communism', 7: 'Autocracy', 8: 'Techno-Imperialism' }, power: 'hide', can: 'Its buildings go underground. Behind the blast doors nukes and attacks do them little harm.', but: 'Nobody works, trains or shoots behind closed doors.' },
};
export const KINDS = Object.keys(LINES), lineName = (line, age) => LINES[line].names[Math.min(8, Math.max(6, age))];
/** Which line a people takes up on its own, if nobody chooses. Every line has four, so that a match shows different ones. */
const OWN = { aldermark: 'ws', korrund: 'co', vessany: 'fm', oyuun: 'co', hallin: 'ws', tirrash: 'fm', sarevo: 'co', ombari: 'ws', quenlow: 'fm', meshet: 'fm', jorvane: 'ws', lindrel: 'co' };
export const lineOf = (realm) => OWN[realm] || 'ws';

// ── what the lines call their houses and people ──
const by = (T, L) => { for (const [k, [fm, ws, co]] of Object.entries(L)) { const o = {}; [fm, ws, co].forEach((n, i) => { if (n) o[KINDS[i]] = typeof n === 'string' ? { 8: n } : { 6: n[0], 7: n[1], 8: n[2] }; }); T[k].lines = o; } };
by(BUILDINGS, {
  hall: [['Chamber of Commerce', 'Parliament', 'Corporate Headquarters'], ['Town Hall', 'Civic Centre', 'Garden Dome'], ["Workers' Hall", 'State Palace', 'Directorate']],
  cottage: [['Tenement', 'Condominium', 'Living Pods'], ['Council Flats', 'Eco Flats', 'Garden Tower'], ["Workers' Block", 'Panel Block', 'Sector Block']],
  market: [['Department Store', 'Stock Exchange', 'Fulfilment Centre'], ['Co-op', 'Organic Market', 'Commons'], ['State Shop', 'Ration Store', 'Requisition Depot']],
  abbey: [['Bank', 'Flagship Store', 'Data Bank'], ['Public Hospital', 'Health Centre', 'Healing Garden'], ['House of Culture', 'Ministry of Information', 'Doctrine Hall']],
  keep: [['Private Garrison', 'Contractor Base', 'Corporate Citadel'], ['National Guard Fort', 'Peacekeeper Base', 'Living Fortress'], ['Army Headquarters', 'Security Command', 'War Citadel']],
  field: ['', 'Food Forest', 'Organic Processing Plant'], granary: ['', 'Harvest Hall', 'Ration Works'], sawpit: ['', '', 'Fibre Works'], delving: ['', '', 'Labour Mine'],
});
by(UNITS, { friar: [['Banker', 'Influencer', 'Executive'], ['Social Worker', 'Inspector', 'Ecologist'], ['Agitator', 'Political Officer', 'Overseer']] });

// ── who can do what ──
const GROUNDED = new Set(['beacon', 'tower', 'rail', 'railbridge']), LOW = new Set(['wall', 'gate', 'palisade', 'picket', 'field', 'harbour', 'fishtrap']);
/** What a building can do for itself in the Space Age: 'fly', 'mend', 'hide' or nothing. The blocks say the same (src/blocks/index.js, powerOf). */
export const powerOf = (type, age, line) => (age < 8 || GROUNDED.has(type) || (line !== 'ws' && LOW.has(type)) ? '' : LINES[line].power);
/** What it can do at this moment: nothing while it is being built or while the realm changes its government. */
export const canDo = (S, b) => { const P = S.players[b.p]; return b.unit || !b.done || P.revolt || (P.alone && S.tick - P.alone > ALONE) ? '' : powerOf(b.type, P.charter, P.line); };
/** Whether a building is open: on the ground, and above it. */
export const works = (b) => !b.sky && !b.hid;
/** Behind closed blast doors: so much of every hit, and of every nuke, still gets through. Nobody inside is hurt, and nobody attacks it without being told to. */
export const DOORS = { hit: 0.1, nuke: 0.12 };
export const safe = (b) => b.hid === 2;

/** So long do doors stay shut and ships stay up once a realm has no villager left: otherwise a match might never end. */
const ALONE = 45 * TPS;
export const REVOLT = { cost: [0, 0, 0, 1000], time: 45 };
const RISE = 30, SINK = 36, SPEED = 1.6, SHUT = 72, OPEN = 56, REST = 10 * TPS, WHOLE = 60 * TPS;
/** r tiles wide, force and share = harm to a building in the middle, in points and as a part of its full strength, more = what every further one costs on top, warn = seconds of siren, miss = how far off it may land, poison = seconds, range = tiles from its base. */
export const NUKES = {
  fm: { name: 'Contract Nuke', r: 9, force: 1400, share: 0.5, cost: [0, 300, 0, 900], more: 300, time: 60, warn: 20, miss: 0, poison: 60, range: 45, note: 'The biggest circle and the most damage. Costs more with every one you order' },
  ws: { name: 'Treaty Nuke', r: 6.5, force: 1100, share: 0.42, cost: [0, 300, 0, 700], more: 0, time: 60, warn: 40, miss: 0, poison: 0, range: 45, note: 'Leaves no poison behind, but has to be announced forty seconds before' },
  co: { name: 'State Nuke', r: 7, force: 1100, share: 0.42, cost: [0, 200, 0, 450], more: 0, time: 30, warn: 20, miss: 4, poison: 60, range: 45, note: 'Cheap and quickly built. Does not always land where you aimed' },
};
/** So many seconds between the order and the launch. Whoever gave the order can take it back until then, and whoever brings the base or the boat down in that time has stopped it. */
export const COUNT = 10;
/** What a nuclear submarine carries: six small ones, which come down scattered over an area (area = how far from the middle). They do not reach far, and they are loaded at a dock, for a price. */
export const SIX = { n: 6, name: 'Small Nukes', area: 5.5, r: 2.7, force: 420, share: 0.14, range: 15, cost: [0, 200, 0, 420], time: 30, warn: 8, poison: 18 };
/** How far what stands ready here can be sent. In a tale the story decides, and nothing is too far. */
export const nukeReach = (S, e) => (e.unit ? SIX.range : S.tale ? 1e9 : NUKES[e.armed || S.players[e.p].line].range);
/** A dock of one's own side where a submarine is served, the nearest one: or null. */
export function dockOf(S, u) { let best = null, bd = 1e9; const t = S.players[u.p].team; for (const b of S.ents) if (b.type === 'harbour' && b.done && b.hp > 0 && b.p >= 0 && S.players[b.p].team === t && works(b)) { const d = gap(u, b); if (d < bd) { bd = d; best = b; } } return best; }
const SERVED = 2.4;
/** Defcon goes on for so many seconds after the last one has come down. */
export const AFTER = 60;
export const nukeCost = (S, p) => { const P = S.players[p], n = NUKES[P.line]; return n.cost.map((v, i) => v + (i === 3 ? n.more * P.nukes : 0)); };
/** Why this realm can not change to a line now, or null: { never } { early } { busy } { once } { air }. */
export function whyNot(S, p, line) {
  const P = S.players[p]; if (!LINES[line] || S.last < 6) return { never: true }; if (P.charter < 6) return { early: true }; if (P.revolt) return { busy: true }; if (P.chose && line === P.line) return { same: true }; if (!P.chose) return null;
  if (P.turned === P.charter) return { once: true }; return S.ents.some((b) => b.p === p && b.sky) ? { air: true } : null;
}

// ── orders ──
/** What is not in the list of orders in sim.js: true when it was done. */
export function decree(S, P, c, mine) {
  const those = () => (c.all ? S.ents.filter((e) => e.p === P.id && e.hp > 0) : mine(c.ids)).filter((b) => !b.unit && b.done);
  switch (c.k) {
    case 'govern': {
      if (whyNot(S, P.id, c.line)) return false; if (!P.chose) { P.chose = true; turn(S, P, c.line, true); return true; }
      if (!canPay(P, REVOLT.cost)) return false; pay(P, REVOLT.cost); P.revolt = S.tick + REVOLT.time * TPS; P.next = c.line; P.turned = P.charter; for (const b of S.ents) if (b.p === P.id && b.hid) uncover(S, b); S.events.push({ k: 'revolt', p: P.id, line: c.line }); return true;
    }
    case 'lift': { let n = 0; for (const b of those()) if ((!b.sky || b.sky === 3) && lift(S, b)) n++; return n > 0; }
    case 'land': { let n = 0; for (const b of those()) { if (b.sky === 1) { b.sky = 3; b.skyAt = S.tick; b.to = null; n++; } else if (b.sky === 2) { const h = b.home, at = h && far(b.x, b.y, h[0] + b.size / 2, h[1] + b.size / 2) < 3 && clear(S, b, h[0], h[1]) ? h : berth(S, b, b.x, b.y, 16); if (at) { b.to = goal(b, at); n++; } else S.events.push({ k: 'noroom', p: b.p, x: b.x, y: b.y }); } } return n > 0; }
    case 'fly': {
      const bs = those().filter((b) => b.sky || canDo(S, b) === 'fly'); if (!bs.length || !Number.isFinite(c.x) || !Number.isFinite(c.y)) return false;
      if (c.tile) { const b = bs[0]; if (!Number.isInteger(c.x) || !Number.isInteger(c.y) || (!b.sky && b.tx === c.x && b.ty === c.y) || !clear(S, b, c.x, c.y) || !lift(S, b)) return false; b.to = goal(b, [c.x, c.y]); return true; }
      let mx = 0, my = 0, n = 0; for (const b of bs) { mx += b.x / bs.length; my += b.y / bs.length; }
      for (const b of bs) { const h = b.size / 2, x = Math.min(S.N - h - 1, Math.max(h + 1, c.x + b.x - mx)), y = Math.min(S.N - h - 1, Math.max(h + 1, c.y + b.y - my)); if (!lift(S, b)) continue; const at = berth(S, b, x, y, 6); b.to = at ? goal(b, at) : { x, y, tx: 0, ty: 0, land: false }; n++; } return n > 0;
    }
    case 'hide': { let n = 0; for (const b of those()) if (c.on ? canDo(S, b) === 'hide' && (!b.hid || b.hid === 3) : b.hid === 1 || b.hid === 2) { if (c.on) { b.hid = 1; b.hidAt = S.tick; P.chose = true; } else uncover(S, b); n++; } return n > 0; }
    case 'arm': { const b = those()[0]; if (!b || b.type !== 'missiles' || b.armed || P.revolt || b.queue.some((q) => q.nuke)) return false; const cost = nukeCost(S, P.id), t = NUKES[P.line].time * TPS; if (!canPay(P, cost)) return false; pay(P, cost); P.nukes++; b.queue.push({ nuke: P.line, left: t, all: t, cost }); return true; }
    case 'launch': { // the count begins; a submarine first goes where it reaches the place from
      const b = mine(c.ids).find((e) => e.armed && !e.aim && (e.unit ? !e.in : e.done && works(e))); if (!b || S.truce || P.revolt || !Number.isFinite(c.x) || !Number.isFinite(c.y)) return false; const x = Math.min(S.N - 1, Math.max(1, c.x)), y = Math.min(S.N - 1, Math.max(1, c.y));
      if (b.unit) { b.queue.length = 0; b.order = { k: 'salvo', x, y }; b.way = null; b.stuck = 0; b.shore = null; return true; } if (far(b.x, b.y, x, y) > nukeReach(S, b)) return false; begin(S, b, x, y); return true;
    }
    case 'abort': { let n = 0; for (const b of mine(c.ids)) if (b.aim) { halt(S, b); n++; } else if (b.unit && b.order.k === 'salvo') { b.order = { k: 'idle' }; n++; } return n > 0; }
    case 'load': { let n = 0; for (const u of mine(c.ids)) { if (!u.unit || u.armed || u.taking || P.revolt || !stat(S, P.id, u.type).six) continue; const d = dockOf(S, u); if (!d || !canPay(P, SIX.cost)) continue; pay(P, SIX.cost); u.taking = { kind: P.line, left: SIX.time * TPS, all: SIX.time * TPS, at: 0 }; if (gap(u, d) > SERVED) { u.queue.length = 0; u.order = { k: 'dock', b: d.id }; u.way = null; u.stuck = 0; } n++; } return n > 0; }
    case 'unload': { let n = 0; for (const u of mine(c.ids)) if (u.taking) { u.taking = null; pay(P, SIX.cost, 1); n++; } return n > 0; }
    default: return false;
  }
}
/** A new government takes over at once: everything that stands follows it. */
export function turn(S, P, line, calm = false) { P.line = line; P.revolt = 0; P.next = ''; for (const b of S.ents) if (b.p === P.id && b.hid) { b.hid = 0; } S.events.push({ k: 'govern', p: P.id, line, calm }); }
/** A missile out of the clear sky, which nobody has launched: from the codes, or from the arbiter of a match (p = -1). Five seconds of siren, and it comes down exactly there. */
export function heaven(S, p, x, y) { const kind = S.players[p]?.line || 'fm', end = S.tick + 5 * TPS; S.nukes.push({ id: S.nextId++, p, kind, sky: true, x, y, hx: x, hy: y, from: [x, y], at: S.tick, end, r: NUKES[kind].r }); alarm(S, end + AFTER * TPS, p); }
function alarm(S, until, p) { const was = S.defcon; S.defcon = Math.max(S.defcon, until); if (!was) S.events.push({ k: 'defcon', p }); }
function uncover(S, b) { if (b.hid === 1 || b.hid === 2) { b.hid = 3; b.hidAt = S.tick; } }

// ── flying ──
const far = (x, y, a, b) => Math.sqrt((x - a) * (x - a) + (y - b) * (y - b)), goal = (b, [tx, ty]) => ({ x: tx + b.size / 2, y: ty + b.size / 2, tx, ty, land: true });
/** Room for it there, and no other ship on its way to the same place. */
export function clear(S, b, tx, ty) { if (!canPlace(S, b.p, b.type, tx, ty, b.id)) return false; for (const o of S.ents) if (o !== b && !o.unit && o.sky && o.to?.land && tx < o.to.tx + o.size && tx + b.size > o.to.tx && ty < o.to.ty + o.size && ty + b.size > o.to.ty) return false; return true; }
/** The nearest place where it can come down. */
export function berth(S, b, x, y, most) { const cx = Math.round(x - b.size / 2), cy = Math.round(y - b.size / 2); let best = null, bd = most * most + 1; for (let j = -most; j <= most; j++) for (let i = -most; i <= most; i++) { const d = i * i + j * j; if (d < bd && clear(S, b, cx + i, cy + j)) { bd = d; best = [cx + i, cy + j]; } } return best; }
function lift(S, b) { if (b.sky === 1 || b.sky === 2) return true; if (!b.sky && canDo(S, b) !== 'fly') return false; if (!b.sky) { b.home = [b.tx, b.ty]; if (b.guests?.length) goOut(S, b); S.players[b.p].chose = true; S.events.push({ k: 'lift', p: b.p, id: b.id, x: b.x, y: b.y }); } b.sky = 1; b.skyAt = S.tick; b.to = null; return true; }
/** Takes the ground under it, or gives it back. */
function ground(S, b, on) { for (let j = b.ty; j < b.ty + b.size; j++) for (let i = b.tx; i < b.tx + b.size; i++) { const k = j * S.N + i; if (on) { S.at[k] = b.id; S.solid[k] = 1; } else if (S.at[k] === b.id) { S.at[k] = 0; S.solid[k] = 0; } } S.ver++; }
function soar(S, b) {
  const t = S.tick - b.skyAt; b.px = b.x; b.py = b.y; if (b.sky === 1) { if (t >= RISE) { ground(S, b, false); b.sky = 2; b.air = true; b.skyAt = S.tick; } return; }
  if (b.sky === 3) { if (t >= SINK) { b.sky = 0; b.to = null; S.events.push({ k: 'landed', p: b.p, id: b.id, x: b.x, y: b.y }); } return; }
  const to = b.to; if (!to) return; const dx = to.x - b.x, dy = to.y - b.y, d = Math.sqrt(dx * dx + dy * dy), v = SPEED / TPS;
  if (d > v) { b.x += dx / d * v; b.y += dy / d * v; b.tx = Math.round(b.x - b.size / 2); b.ty = Math.round(b.y - b.size / 2); }
  else if (!to.land) { b.x = to.x; b.y = to.y; b.to = null; }
  else if (canPlace(S, b.p, b.type, to.tx, to.ty)) { b.x = to.x; b.y = to.y; b.tx = to.tx; b.ty = to.ty; ground(S, b, true); b.sky = 3; b.air = false; b.skyAt = S.tick; }
  else { b.to = null; const at = berth(S, b, to.x, to.y, 5); if (at) b.to = goal(b, at); else S.events.push({ k: 'noroom', p: b.p, x: b.x, y: b.y }); }
  if (b.relics) for (const r of S.relics) if (r.in === b.id) { r.x = b.x; r.y = b.y; }
}
/** What a building does for itself in one step. False while it is shut or in the air and nobody can work in it. */
export function selfCare(S, b, st) {
  if (b.sky) soar(S, b); else if (b.hid === 1) { if (S.tick - b.hidAt >= SHUT) { b.hid = 2; S.events.push({ k: 'shut', p: b.p, id: b.id, x: b.x, y: b.y }); } } else if (b.hid === 3 && S.tick - b.hidAt >= OPEN) { b.hid = 0; S.events.push({ k: 'opened', p: b.p, id: b.id, x: b.x, y: b.y }); }
  if (b.hp < st.hp && S.tick - (b.hitAt ?? -999) > REST && canDo(S, b) === 'mend') b.hp = Math.min(st.hp, b.hp + st.hp / WHOLE); return works(b);
}

// ── missiles, Defcon, poison ──
/** The count begins, and everybody hears of it: who is about to launch, and where from, but not where to. */
export function begin(S, e, x, y) { e.aim = { x, y, at: S.tick, end: S.tick + COUNT * TPS }; S.events.push({ k: 'count', p: e.p, id: e.id, x: e.x, y: e.y, tx: x, ty: y, end: e.aim.end, sub: !!e.unit }); }
function halt(S, e) { e.aim = null; S.events.push({ k: 'halted', p: e.p, id: e.id, x: e.x, y: e.y }); }
/** Every step of something that stands ready: the count, and the loading at a dock. */
export function ready(S, e) {
  if (e.aim) { const P = S.players[e.p]; if (P.revolt || S.truce || !e.armed || (!e.unit && !works(e))) halt(S, e); else if (S.tick >= e.aim.end) away(S, e); }
  if (e.taking) { const q = e.taking; if ((S.tick + e.id) % 5 === 0) { const d = dockOf(S, e); q.at = d && gap(e, d) <= SERVED ? 1 : 0; } if (q.at) { q.left -= S.players[e.p].quick ? 40 : 1; if (q.left <= 0) { e.armed = q.kind; e.taking = null; S.events.push({ k: 'armed', p: e.p, id: e.id, x: e.x, y: e.y, sub: true }); } } }
}
/** Where the six come down: one near the middle, five around it, never twice the same. */
const ROUND = [[0, -0.12], [0, -1], [0.951, -0.309], [0.588, 0.809], [-0.588, 0.809], [-0.951, -0.309]];
function away(S, e) {
  const { x, y } = e.aim, from = [e.x, e.y], p = e.p, kind = e.armed; e.aim = null; e.armed = '';
  if (!e.unit) {
    const n = NUKES[kind], off = () => (n.miss ? (S.rng.int(2 * n.miss * 4 + 1) - n.miss * 4) / 4 : 0), m = { id: S.nextId++, p, kind, x, y, hx: x + off(), hy: y + off(), from, at: S.tick, end: S.tick + n.warn * TPS, r: n.r }; S.nukes.push(m); S.events.push({ k: 'launch', p, id: m.id, x, y, r: m.r, end: m.end, from }); alarm(S, m.end + AFTER * TPS, p); return;
  }
  const sx = S.rng.int(2) ? 1 : -1, sy = S.rng.int(2) ? 1 : -1, turned = S.rng.int(2), jit = () => (S.rng.int(41) - 20) / 20 * 0.9, in_ = (v) => Math.min(S.N - 1, Math.max(1, v)); let end = 0;
  for (let i = 0; i < SIX.n; i++) { const [a, b] = ROUND[i], w = SIX.area * (0.72 + S.rng.int(29) / 100), dx = (turned ? b : a) * sx * w + jit(), dy = (turned ? a : b) * sy * w + jit(), hx = in_(x + dx), hy = in_(y + dy), at = S.tick + i * 9; end = at + SIX.warn * TPS; S.nukes.push({ id: S.nextId++, p, kind, small: true, x: hx, y: hy, hx, hy, from, at, end, r: SIX.r }); }
  e.loud = S.tick; S.events.push({ k: 'launch', p, id: S.nextId - 1, x, y, r: SIX.area + SIX.r, end, from, n: SIX.n }); alarm(S, end + AFTER * TPS, p);
}
/** Every tree around a place is gone. */
export function raze(S, x, y, w) { let any = false; for (let j = Math.max(0, Math.floor(y - w)); j <= Math.min(S.N - 1, y + w); j++) for (let i = Math.max(0, Math.floor(x - w)); i <= Math.min(S.N - 1, x + w); i++) { const k = j * S.N + i; if (S.nodeK[k] === K.TREE && far(i + 0.5, j + 0.5, x, y) < w) { S.nodeK[k] = 0; S.nodeA[k] = 0; any = true; S.events.push({ k: 'node', i: k, x: i, y: j }); } } if (any) S.ver++; }
export function die(S, e, from) { e.hp = 0; const D = S.players[e.p], A = S.players[from]; if (e.unit) D.tally.lost++; if (A && from !== e.p && D.team !== A.team) { if (e.unit) A.tally.killed++; else A.tally.razed++; } S.events.push({ k: e.unit ? 'die' : 'fall', id: e.id, p: e.p, by: from, type: e.type, x: e.x, y: e.y, dx: e.dx, dy: e.dy, size: e.size, blast: true }); }
/** Friend and foe alike: nobody in the middle is left, houses fall, big buildings are badly damaged. */
function burst(S, m) {
  const n = m.small ? SIX : NUKES[m.kind], x = m.hx, y = m.hy, q = { x, y }; S.events.push({ k: 'nuke', p: m.p, x, y, r: m.r, kind: m.kind, small: !!m.small });
  for (const e of S.ents) { if (e.hp <= 0 || e.in) continue; const d = gap(q, e) / m.r; if (d > 1 || (e.under && d > 0.45) /* the water holds it off */) continue; if (e.unit) { if (d < 0.72 || (e.hp -= stat(S, e.p, e.type).hp * 0.6) <= 0) die(S, e, m.p); else e.hitAt = S.tick; } else { e.hp -= (n.force + n.share * stat(S, e.p, e.type).hp) * (1 - 0.6 * d) * (safe(e) ? DOORS.nuke : 1); e.hitAt = S.tick; if (safe(e)) S.events.push({ k: 'held', x: e.x, y: e.y, id: e.id }); if (e.hp <= 0) die(S, e, m.p); } }
  raze(S, x, y, m.r * 0.75); S.ver++;
  const ill = m.ill ?? (m.small && !NUKES[m.kind].poison ? 0 : n.poison); if (ill) taint(S, x, y, m.r * 0.8, ill);
}
/** Ground that makes people ill for a while. Whoever sits in a machine, a ship or a house is safe from it. */
export function taint(S, x, y, r, seconds) { S.poison.push({ x, y, r, until: S.tick + seconds * TPS }); S.events.push({ k: 'poison', x, y, r }); }
/** A Nuclear Plant that is shot down leaves its poison behind; one that is taken apart in peace does not, and neither does a fusion plant. */
export function legacy(S, b) { const P = S.players[b.p]; if (b.type === 'plant' && b.done && P.charter === 7 && P.alive && !b.calm) taint(S, b.x, b.y, 5, 45); }
export function politics(S) {
  if (S.tick % TPS === 0) for (const P of S.players) {
    if (!P.alive || P.charter < 8) continue; if (S.ents.some((e) => e.unit && e.p === P.id && e.cls === 'folk' && e.hp > 0)) { P.alone = 0; continue; } if (!P.alone) P.alone = S.tick; if (S.tick - P.alone <= ALONE) continue; let n = 0;
    for (const b of S.ents) if (!b.unit && b.p === P.id) { if (b.hid === 1 || b.hid === 2) { uncover(S, b); n++; } else if (b.sky === 2 && !b.to) { const at = berth(S, b, b.x, b.y, 16); if (at) { b.to = goal(b, at); n++; } } } if (n) S.events.push({ k: 'forsaken', p: P.id });
  }
  for (const P of S.players) if (P.revolt && S.tick >= P.revolt) turn(S, P, P.next);
  if (S.nukes.length) { for (const m of S.nukes) if (S.tick >= m.end) burst(S, m); S.nukes = S.nukes.filter((m) => S.tick < m.end); }
  if (S.defcon && S.tick >= S.defcon) { S.defcon = 0; S.events.push({ k: 'allclear' }); }
  if (S.poison.length) { S.poison = S.poison.filter((q) => S.tick < q.until); if (S.tick % TPS === 0) for (const q of S.poison) for (const e of S.ents) if (e.unit && e.hp > 0 && !e.in && !e.sea && !e.air && !UNITS[e.type].engine && far(e.x, e.y, q.x, q.y) < q.r) { e.hp -= 1 + stat(S, e.p, e.type).hp * 0.045; e.hitAt = S.tick; if (e.hp <= 0) die(S, e, -1); } }
}

// ── the computer players ──
/** Holds office, looks after its buildings, runs from missiles and now and then sends one. True while it saves up for the next. */
export function reign(S, P, give, M, L, towns, folk, army, raise) {
  if (P.charter > 5 && !P.chose) give({ k: 'govern', line: P.line }); const clever = smart(P);
  if (P.charter > 7) {
    const hot = []; for (const e of S.ents) if (e.unit && !e.in && e.hp > 0 && soldier(e) && foes(S, P.id, e.p)) hot.push(e);
    for (const b of towns) {
      if (!b.done) continue; const can = canDo(S, b); if (can !== 'fly' && can !== 'hide') continue; let near = null, nd = 11; for (const e of hot) { const d = gap(e, b); if (d < nd) { nd = d; near = e; } }
      if (can === 'hide') { const doom = S.nukes.some((m) => gap(m, b) < m.r + 2.5); /* the siren: down they go, and they stay there until it has come down */ if (doom) { if (clever && (!b.hid || b.hid === 3)) give({ k: 'hide', ids: [b.id], on: true }); } else if (b.hid === 2 && !near) give({ k: 'hide', ids: [b.id], on: false }); else if (!b.hid && near && clever && !BUILDINGS[b.type].atk && S.tick - (b.hitAt ?? -999) < 80 && b.hp < stat(S, b.p, b.type).hp * 0.6) give({ k: 'hide', ids: [b.id], on: true }); continue; }
      if (b.sky === 2 && !b.to && !near) give({ k: 'land', ids: [b.id] }); else if (!b.sky && near && clever && S.tick - (b.skyAt ?? -9999) > 1500 && S.tick - (b.hitAt ?? -999) < 80 && b.hp < stat(S, b.p, b.type).hp * 0.4) { const dx = b.x - near.x, dy = b.y - near.y, l = Math.sqrt(dx * dx + dy * dy) || 1; give({ k: 'fly', ids: [b.id], x: b.x + dx / l * 13, y: b.y + dy / l * 13 }); }
    }
  }
  if (!clever) return false;
  // a red circle over one's own people: everybody out of it, and what can fly flies
  for (const m of S.nukes) {
    if ((M.fled || 0) >= m.id || S.tick - m.at < 30) continue; M.fled = m.id; const out = (e, w) => { let dx = e.x - m.x, dy = e.y - m.y; const l = Math.sqrt(dx * dx + dy * dy); if (l > m.r + 1) return null; if (l < 0.5) { dx = 1; dy = 0; } const k = (m.r + w) / (l < 0.5 ? 1 : l); return [Math.min(S.N - 3, Math.max(3, m.x + dx * k)), Math.min(S.N - 3, Math.max(3, m.y + dy * k))]; };
    for (const u of [...folk, ...army].slice(0, 60)) { const to = out(u, 3); if (to) give({ k: 'go', ids: [u.id], x: to[0], y: to[1] }); } for (const b of towns) if (b.done && canDo(S, b) === 'fly') { const to = out(b, 5); if (to) give({ k: 'fly', ids: [b.id], x: to[0], y: to[1] }); }
  }
  // somebody counts down within reach: whoever is near goes there at once
  for (const e of S.ents) if (e.aim && e.hp > 0 && foes(S, P.id, e.p) && M.hush !== e.aim.end) { const near = army.filter((u) => gap(u, e) < 16 && (!e.sea || (stat(S, u.p, u.type).range || 0) >= 2)); const boats = e.sea ? S.ents.filter((u) => u.sea && u.p === P.id && soldier(u) && u.hp > 0 && gap(u, e) < 22) : []; if (near.length + boats.length) { M.hush = e.aim.end; give({ k: 'go', ids: [...near, ...boats].map((u) => u.id), id: e.id }); } }
  if (P.charter < 7 || S.tick < 9000 * L.patience) return false; flotilla(S, P, give, M);
  // the base has to stand where it reaches somebody: as far forward as that takes, but never on the enemy's doorstep
  const home = towns.find((b) => b.type === 'hall') || towns[0]; let foe = null, fd = 1e9; if (home) for (const b of S.ents) if (!b.unit && b.hp > 0 && foes(S, P.id, b.p) && !BUILDINGS[b.type].wall && !BUILDINGS[b.type].track) { const d = far(home.x, home.y, b.x, b.y); if (d < fd) { fd = d; foe = b; } } const reach = NUKES[P.line].range - 3, fore = Math.max(0, fd - reach); if (!foe) return false;
  if (P.res[1] > 500 && P.res[2] > 200 && P.res[3] > 400 && fore < Math.min(42, fd * 0.55)) { if (fore < 5) raise('missiles'); else raise('missiles', home.x + (foe.x - home.x) / fd * fore, home.y + (foe.y - home.y) / fd * fore); } const base = towns.find((b) => b.type === 'missiles' && b.done); if (!base || base.aim || !S.ents.some((b) => !b.unit && b.hp > 0 && foes(S, P.id, b.p) && far(base.x, base.y, b.x, b.y) < nukeReach(S, base))) return false;
  if (!base.armed && !base.queue.length) { const c = nukeCost(S, P.id); if (P.res[3] > c[3] + 60 && P.res[1] > c[1]) return !give({ k: 'arm', ids: [base.id] }); if (army.length < 18 || S.tick - (M.sent ?? -99999) < 6000) return false; M.since ??= S.tick; if (S.tick - M.since > 3000) { M.since = undefined; M.sent = S.tick; return false; } return true; }
  if (!base.armed || !works(base) || S.nukes.length || S.truce || S.defcon || S.nukes.some((m) => m.p === P.id)) return false;
  const best = prize(S, P, NUKES[base.armed].r, 5, (b) => far(base.x, base.y, b.x, b.y) < nukeReach(S, base));
  if (best) { M.sent = S.tick; M.since = undefined; give({ k: 'launch', ids: [base.id], x: best.x, y: best.y }); } return false;
}
/** Where a circle of this size does the enemy the most harm and oneself the least: a building of theirs, or null. */
function prize(S, P, r, least, ok) {
  let best = null, most = least; for (const b of S.ents) { if (b.unit || b.hp <= 0 || !foes(S, P.id, b.p) || !ok(b)) continue; let v = 0; for (const e of S.ents) { if (e.hp <= 0 || e.p < 0 || e.in) continue; const d = gap(b, e); if (d > r) continue; const w = e.unit ? 0.25 : e.type === 'field' || BUILDINGS[e.type].wall || BUILDINGS[e.type].track ? 0.1 : 1 + BUILDINGS[e.type].hp / 1500; v += foes(S, P.id, e.p) ? w : -2 * w; } if (v > most) { most = v; best = b; } } return best;
}
/** Nuclear submarines of a computer player: loaded when there is plenty, sent when a town of the enemy lies near enough to the water. */
function flotilla(S, P, give, M) {
  if (S.truce || !stat(S, P.id, 'submarine').six) return; const boats = S.ents.filter((e) => e.type === 'submarine' && e.p === P.id && e.hp > 0);
  for (const u of boats) {
    if (u.aim || u.taking || u.order.k === 'salvo') continue; if (!u.armed) { if (P.res[3] > SIX.cost[3] * 1.8 && P.res[1] > SIX.cost[1] * 1.4 && dockOf(S, u)) give({ k: 'load', ids: [u.id] }); continue; }
    if (S.defcon || S.nukes.length || S.tick - (M.dived ?? -9999) < 1200) continue; M.dived = S.tick; const b = prize(S, P, SIX.area + 1, 3, (q) => !!shoreSpot(S, q.x, q.y, SIX.range - 1)); if (b) give({ k: 'launch', ids: [u.id], x: b.x, y: b.y });
  }
}
