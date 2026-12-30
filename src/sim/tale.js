// What the storyteller of a campaign may do inside a match and no player may: people who arrive, change sides or leave, what may be built so far,
// and the end. Only matches with a `tale` in their setup listen to it. It stays exact: the same orders give the same match, and a saved one goes on.
import { UNITS, BUILDINGS, TECHS } from './data.js';

/** A calendar that stands still in the middle of one season (0 to 3). */
export const still = (season) => { const L = 1e9, from = [0, 0, 0, 0].map((_, i) => (i === season ? -L / 2 : i < season ? -L * 2 : L)); return { year: L * 4, from, len: [L, L, L, L] }; };

/** c.what: add, house, own, gone, hurt, goods, tech, age, only, truce, tag, ground, alarm, arm, missile, line, still, end. `act` holds what the simulation itself uses for these things. */
export function fate(S, c, act) {
  const P = S.players[c.to ?? 0], us = () => (c.ids || []).map((i) => S.byId.get(i)).filter((e) => e && e.hp > 0), num = Number.isFinite; if (!P) return false;
  const again = (p, f) => { const Q = S.players[p], old = Q.stats; f?.(); Q.stats = {}; for (const e of S.ents) if (e.p === p && old[e.type]) { const n = act.stat(S, p, e.type).hp, o = old[e.type].hp; if (n !== o) e.hp *= n / o; } };
  switch (c.what) {
    case 'add': { const d = UNITS[c.type]; if (!d || !num(c.x) || !num(c.y)) return false; let left = Math.min(60, c.n || 1); const wide = c.wide || 0.95; for (let r = 0; r < 16 && left; r++) for (let j = -r; j <= r && left; j++) for (let i = -r; i <= r && left; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const x = c.x + i * wide, y = c.y + j * wide; if (x < 1 || y < 1 || x > S.N - 1 || y > S.N - 1 || !act.open(S, d, P, x | 0, y | 0)) continue; const u = act.addUnit(S, c.to ?? 0, c.type, x, y); if (c.tag) u.tag = c.tag; if (c.part) u.hp *= c.part; if (num(c.stance)) { u.stance = c.stance; u.hold = c.stance === 2; } left--; } break; }
    case 'house': { const d = BUILDINGS[c.type]; if (!d) return false; let at = null; for (let r = 0; r < 9 && !at; r++) for (let j = -r; j <= r && !at; j++) for (let i = -r; i <= r; i++) if (Math.max(Math.abs(i), Math.abs(j)) === r && act.canPlace(S, c.to ?? 0, c.type, c.x + i, c.y + j)) { at = [c.x + i, c.y + j]; break; } if (!at) return false; const b = act.addBuilding(S, c.to ?? 0, c.type, at[0], at[1], c.done !== false); if (c.tag) b.tag = c.tag; if (c.part) b.hp *= c.part; break; }
    case 'own': for (const e of us()) { const from = e.p; if (from === c.to) continue; const a = act.stat(S, from, e.type).hp, b = act.stat(S, c.to, e.type).hp; e.p = c.to; e.hp = Math.min(b, e.hp * b / a); if (e.unit) { e.queue.length = 0; e.order = { k: 'idle' }; e.job = null; e.way = null; e.stance = 0; e.hold = false; for (const i of e.guests || []) { const g = S.byId.get(i); if (g) g.p = c.to; } } else { e.queue.length = 0; e.rally = null; if (BUILDINGS[e.type].gate) for (let j = e.ty; j < e.ty + e.size; j++) for (let i = e.tx; i < e.tx + e.size; i++) S.solid[j * S.N + i] = 2 + S.players[c.to].team; S.ver++; } } break;
    case 'gone': { const out = new Set(us()); if (!out.size) return false; for (const e of out) act.farewell(S, e); S.ents = S.ents.filter((e) => { if (!out.has(e)) return true; e.hp = 0; act.remove(S, e); return false; }); break; }
    case 'hurt': for (const e of us()) e.hp = Math.max(1, Math.min(act.stat(S, e.p, e.type).hp, c.part != null ? act.stat(S, e.p, e.type).hp * c.part : e.hp + (c.n || 0))); break;
    case 'slay': for (const e of us()) { e.hp = 0; S.events.push({ k: e.unit ? 'die' : 'fall', id: e.id, p: e.p, type: e.type, x: e.x, y: e.y, dx: e.dx, dy: e.dy, size: e.size }); } break;
    case 'goods': for (let i = 0; i < 4; i++) { const n = c.res?.[i]; if (num(n)) P.res[i] = c.set ? Math.max(P.res[i], n) : P.res[i] + Math.max(0, n); } break; /* the story gives and never takes: `set` means at least so much */
    case 'tech': again(P.id, () => { for (const t of c.list || []) if (TECHS[t]) P.techs[t] = true; }); break;
    case 'age': if (P.charter === c.n) return false; for (const b of S.ents) if (!b.unit && b.p === P.id) b.queue = b.queue.filter((q) => q.tech !== 'charter'); P.advancing = false; P.charter = c.n; if (!c.quiet) S.events.push({ k: 'charter', p: P.id, charter: c.n, x: c.x ?? 0, y: c.y ?? 0 }); break;
    case 'only': S.tale.only = Array.isArray(c.list) ? c.list.slice() : null; break;
    case 'truce': S.truce = !!c.on; if (S.truce) for (const e of S.ents) if (e.unit && (e.order.k === 'attack' || e.order.k === 'shell')) { e.order = { k: 'idle' }; e.queue.length = 0; } break;
    case 'tag': for (const e of us()) e.tag = c.tag; break;
    /* the land itself: the water rises (T.MARSH, T.LAKE …) on the tiles listed */
    case 'ground': { let x0 = S.N, y0 = S.N, x1 = 0, y1 = 0; for (const i of c.tiles || []) { if (!(i >= 0 && i < S.N * S.N) || (S.at[i] && c.t !== 7)) continue; const x = i % S.N, y = (i - x) / S.N; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; S.terrain[i] = c.t; if (c.t > 1) { S.nodeK[i] = 0; S.nodeA[i] = 0; } } if (x1 < x0) return false; S.ver++; S.events.push({ k: 'ground', n: c.tiles.length, x0, y0, x1, y1 }); break; }
    case 'alarm': S.defcon = c.on ? S.tick + (c.n || 1e8) : 0; S.events.push({ k: c.on ? 'defcon' : 'allclear', p: c.to ?? 0 }); break;
    /* a missile that stands ready without anybody having paid for it */
    case 'arm': for (const e of us()) if (e.type === 'missiles') { e.armed = c.on === false ? '' : S.players[e.p].line; if (!e.armed) e.aim = null; } break;
    /* a missile out of nowhere: the story chooses how long the siren sounds (n steps), how wide it reaches and how long the ground stays ill */
    case 'missile': { if (!num(c.x) || !num(c.y) || !num(c.n)) return false; const m = { id: S.nextId++, p: P.id, kind: P.line, x: c.x, y: c.y, hx: c.x, hy: c.y, from: [c.fx || c.x, c.fy || c.y], at: S.tick, end: S.tick + c.n, r: c.r || 7, ill: c.ill || 0 }; S.nukes.push(m); if (!S.defcon) S.events.push({ k: 'defcon', p: P.id }); S.defcon = Math.max(S.defcon, m.end + 1200); S.events.push({ k: 'launch', p: P.id, id: m.id, x: m.x, y: m.y, r: m.r, end: m.end, from: m.from }); break; }
    case 'line': act.turn(S, P, c.line, true); P.chose = true; break;
    case 'still': S.cal = still(c.n | 0); S.season = c.n | 0; S.events.push({ k: 'season', season: S.season, year: S.year }); break;
    case 'end': S.over = { team: c.won ? S.players[0].team : S.players[1].team, how: 'tale' }; S.events.push({ k: 'over', ...S.over }); break;
    default: return false;
  }
  act.count(S); return true;
}
