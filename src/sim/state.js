// Governments and what they are good for. From the Industrial Age on every realm has one of three lines; changing it afterwards takes a revolution.
// In the Space Age the buildings themselves can do something: those of the free market fly, those of the social democrats mend, those of the communists
// go underground. The fourth thing in here is what the third one is afraid of: missiles, and the Defcon that keeps the blast doors open.
import { UNITS, BUILDINGS, TPS } from './data.js';
import { stat, canPlace, canPay, pay, goOut, gap, foes, soldier } from './sim.js';
import { K } from './map.js';

export const LINES = {
  fm: { names: { 6: 'Free Market', 7: 'Democracy', 8: 'Techno-Feudalism' }, power: 'fly', can: 'Its buildings are ships. They take off, hover and settle down somewhere else.', but: 'In the air they neither train, study nor shoot.' },
  ws: { names: { 6: 'Social Democracy', 7: 'Welfare State', 8: 'Green Libertarianism' }, power: 'mend', can: 'Its buildings repair themselves, for nothing, a while after the last hit.', but: 'Whatever has collapsed is gone.' },
  co: { names: { 6: 'Communism', 7: 'Autocracy', 8: 'Techno-Imperialism' }, power: 'hide', can: 'Its buildings go underground. Nothing gets through the blast doors.', but: 'Nobody works behind closed doors, and during Defcon they have to stay open.' },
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
const GROUNDED = new Set(['beacon', 'tower']), LOW = new Set(['wall', 'gate', 'palisade', 'picket', 'field', 'harbour', 'fishtrap']);
/** What a building can do for itself in the Space Age: 'fly', 'mend', 'hide' or nothing. The blocks say the same (src/blocks/index.js, powerOf). */
export const powerOf = (type, age, line) => (age < 8 || GROUNDED.has(type) || (line !== 'ws' && LOW.has(type)) ? '' : LINES[line].power);
/** What it can do at this moment: nothing while it is being built or while the realm changes its government. */
export const canDo = (S, b) => { const P = S.players[b.p]; return b.unit || !b.done || P.revolt || (P.alone && S.tick - P.alone > ALONE) ? '' : powerOf(b.type, P.charter, P.line); };
/** Whether a building is open: on the ground, and above it. */
export const works = (b) => !b.sky && !b.hid;
/** Behind closed blast doors nothing reaches it. */
export const safe = (b) => b.hid === 2;

/** So long do doors stay shut and ships stay up once a realm has no villager left: otherwise a match might never end. */
const ALONE = 45 * TPS;
export const REVOLT = { cost: [0, 0, 0, 1000], time: 45 };
const RISE = 30, SINK = 36, SPEED = 1.6, SHUT = 72, OPEN = 56, REST = 10 * TPS, WHOLE = 60 * TPS;
/** r tiles wide, force and share = harm to a building in the middle, in points and as a part of its full strength, more = what every further one costs on top, warn = seconds of siren, miss = how far off it may land, poison = seconds. */
export const NUKES = {
  fm: { name: 'Contract Nuke', r: 9, force: 1400, share: 0.5, cost: [0, 300, 0, 900], more: 300, time: 60, warn: 20, miss: 0, poison: 60, note: 'The biggest circle and the most damage. Costs more with every one you order' },
  ws: { name: 'Treaty Nuke', r: 6.5, force: 1100, share: 0.42, cost: [0, 300, 0, 700], more: 0, time: 60, warn: 40, miss: 0, poison: 0, note: 'Leaves no poison behind, but has to be announced forty seconds before' },
  co: { name: 'State Nuke', r: 7, force: 1100, share: 0.42, cost: [0, 200, 0, 450], more: 0, time: 30, warn: 20, miss: 4, poison: 60, note: 'Cheap and quickly built. Does not always land where you aimed' },
};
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
    case 'hide': { let n = 0; for (const b of those()) if (c.on ? canDo(S, b) === 'hide' && !S.defcon && (!b.hid || b.hid === 3) : b.hid === 1 || b.hid === 2) { if (c.on) { b.hid = 1; b.hidAt = S.tick; P.chose = true; } else uncover(S, b); n++; } return n > 0; }
    case 'arm': { const b = those()[0]; if (!b || b.type !== 'missiles' || b.armed || P.revolt || b.queue.some((q) => q.nuke)) return false; const cost = nukeCost(S, P.id), t = NUKES[P.line].time * TPS; if (!canPay(P, cost)) return false; pay(P, cost); P.nukes++; b.queue.push({ nuke: P.line, left: t, all: t, cost }); return true; }
    case 'launch': {
      const b = those()[0]; if (!b || !b.armed || !works(b) || S.truce || P.revolt || !Number.isFinite(c.x) || !Number.isFinite(c.y)) return false; const n = NUKES[b.armed], x = Math.min(S.N - 1, Math.max(1, c.x)), y = Math.min(S.N - 1, Math.max(1, c.y)), off = () => (n.miss ? (S.rng.int(2 * n.miss * 4 + 1) - n.miss * 4) / 4 : 0);
      const m = { id: S.nextId++, p: P.id, kind: b.armed, x, y, hx: x + off(), hy: y + off(), from: [b.x, b.y], at: S.tick, end: S.tick + n.warn * TPS, r: n.r }; b.armed = ''; S.nukes.push(m); S.events.push({ k: 'launch', p: P.id, id: m.id, x, y, r: m.r, end: m.end, from: m.from }); alarm(S, m.end + AFTER * TPS, P.id); return true;
    }
    default: return false;
  }
}
/** A new government takes over at once: everything that stands follows it. */
export function turn(S, P, line, calm = false) { P.line = line; P.revolt = 0; P.next = ''; for (const b of S.ents) if (b.p === P.id && b.hid) { b.hid = 0; } S.events.push({ k: 'govern', p: P.id, line, calm }); }
function alarm(S, until, p) { const was = S.defcon; S.defcon = Math.max(S.defcon, until); if (!was) S.events.push({ k: 'defcon', p }); for (const b of S.ents) if (b.hid === 1 || b.hid === 2) uncover(S, b); }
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
function die(S, e, from) { e.hp = 0; const D = S.players[e.p], A = S.players[from]; if (e.unit) D.tally.lost++; if (A && from !== e.p && D.team !== A.team) { if (e.unit) A.tally.killed++; else A.tally.razed++; } S.events.push({ k: e.unit ? 'die' : 'fall', id: e.id, p: e.p, type: e.type, x: e.x, y: e.y, dx: e.dx, dy: e.dy, size: e.size, blast: true }); }
/** Friend and foe alike: nobody in the middle is left, houses fall, big buildings are badly damaged. */
function burst(S, m) {
  const n = NUKES[m.kind], x = m.hx, y = m.hy, q = { x, y }; S.events.push({ k: 'nuke', p: m.p, x, y, r: m.r, kind: m.kind });
  for (const e of S.ents) { if (e.hp <= 0 || e.in || e.hid === 2) continue; const d = gap(q, e) / m.r; if (d > 1) continue; if (e.unit) { if (d < 0.72 || (e.hp -= stat(S, e.p, e.type).hp * 0.6) <= 0) die(S, e, m.p); else e.hitAt = S.tick; } else { e.hp -= (n.force + n.share * stat(S, e.p, e.type).hp) * (1 - 0.6 * d); e.hitAt = S.tick; if (e.hp <= 0) die(S, e, m.p); } }
  const w = m.r * 0.75; for (let j = Math.max(0, Math.floor(y - w)); j <= Math.min(S.N - 1, y + w); j++) for (let i = Math.max(0, Math.floor(x - w)); i <= Math.min(S.N - 1, x + w); i++) { const k = j * S.N + i; if (S.nodeK[k] === K.TREE && far(i + 0.5, j + 0.5, x, y) < w) { S.nodeK[k] = 0; S.nodeA[k] = 0; S.events.push({ k: 'node', i: k, x: i, y: j }); } } S.ver++;
  if (n.poison) taint(S, x, y, m.r * 0.8, n.poison);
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
  if (P.charter > 5 && !P.chose) give({ k: 'govern', line: P.line }); const clever = P.ai !== 'easy';
  if (P.charter > 7) {
    const hot = []; for (const e of S.ents) if (e.unit && !e.in && e.hp > 0 && soldier(e) && foes(S, P.id, e.p)) hot.push(e);
    for (const b of towns) {
      if (!b.done) continue; const can = canDo(S, b); if (can !== 'fly' && can !== 'hide') continue; let near = null, nd = 11; for (const e of hot) { const d = gap(e, b); if (d < nd) { nd = d; near = e; } }
      if (can === 'hide') { if (b.hid === 2 && !near) give({ k: 'hide', ids: [b.id], on: false }); else if (!b.hid && near && clever && !BUILDINGS[b.type].atk && S.tick - (b.hitAt ?? -999) < 80 && b.hp < stat(S, b.p, b.type).hp * 0.6) give({ k: 'hide', ids: [b.id], on: true }); continue; }
      if (b.sky === 2 && !b.to && !near) give({ k: 'land', ids: [b.id] }); else if (!b.sky && near && clever && S.tick - (b.skyAt ?? -9999) > 1500 && S.tick - (b.hitAt ?? -999) < 80 && b.hp < stat(S, b.p, b.type).hp * 0.4) { const dx = b.x - near.x, dy = b.y - near.y, l = Math.sqrt(dx * dx + dy * dy) || 1; give({ k: 'fly', ids: [b.id], x: b.x + dx / l * 13, y: b.y + dy / l * 13 }); }
    }
  }
  if (!clever) return false;
  // a red circle over one's own people: everybody out of it, and what can fly flies
  for (const m of S.nukes) {
    if ((M.fled || 0) >= m.id || S.tick - m.at < 30) continue; M.fled = m.id; const out = (e, w) => { let dx = e.x - m.x, dy = e.y - m.y; const l = Math.sqrt(dx * dx + dy * dy); if (l > m.r + 1) return null; if (l < 0.5) { dx = 1; dy = 0; } const k = (m.r + w) / (l < 0.5 ? 1 : l); return [Math.min(S.N - 3, Math.max(3, m.x + dx * k)), Math.min(S.N - 3, Math.max(3, m.y + dy * k))]; };
    for (const u of [...folk, ...army].slice(0, 60)) { const to = out(u, 3); if (to) give({ k: 'go', ids: [u.id], x: to[0], y: to[1] }); } for (const b of towns) if (b.done && canDo(S, b) === 'fly') { const to = out(b, 5); if (to) give({ k: 'fly', ids: [b.id], x: to[0], y: to[1] }); }
  }
  if (P.charter < 7 || S.tick < 9000 * L.patience) return false; if (P.res[1] > 500 && P.res[2] > 200 && P.res[3] > 400) raise('missiles'); const base = towns.find((b) => b.type === 'missiles' && b.done); if (!base) return false;
  if (!base.armed && !base.queue.length) { const c = nukeCost(S, P.id); if (P.res[3] > c[3] + 60 && P.res[1] > c[1]) return !give({ k: 'arm', ids: [base.id] }); if (army.length < 18 || S.tick - (M.sent ?? -99999) < 6000) return false; M.since ??= S.tick; if (S.tick - M.since > 3000) { M.since = undefined; M.sent = S.tick; return false; } return true; }
  if (!base.armed || !works(base) || S.nukes.length || S.truce || S.defcon || S.nukes.some((m) => m.p === P.id)) return false;
  const r = NUKES[base.armed].r; let best = null, most = 5; for (const b of S.ents) { if (b.unit || b.hp <= 0 || !foes(S, P.id, b.p)) continue; let v = 0; for (const e of S.ents) { if (e.hp <= 0 || e.p < 0 || e.in) continue; const d = gap(b, e); if (d > r) continue; const w = e.unit ? 0.25 : e.type === 'field' || BUILDINGS[e.type].wall ? 0.1 : 1 + BUILDINGS[e.type].hp / 1500; v += foes(S, P.id, e.p) ? w : -2 * w; } if (v > most) { most = v; best = b; } }
  if (best) { M.sent = S.tick; M.since = undefined; give({ k: 'launch', ids: [base.id], x: best.x, y: best.y }); } return false;
}
