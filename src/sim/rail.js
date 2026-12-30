// The railway: villagers lay track from one market to another, and from then on a freight train runs between them by itself and pays at every stop.
// Whoever breaks a single piece of the track stops it, and a train that is just passing there is lost.
import { BUILDINGS, TPS } from './data.js';
import { T, K, abyss } from './map.js';
import { works } from './state.js';

/** near: tiles two markets have to be apart, wait: how long a train stands in a station, gone: until a lost train has been replaced, span: how far villagers reach out over the water, long: how many tiles of track a train covers. */
export const RAIL = { near: 12, long: 5.4, wait: 3 * TPS, gone: 25 * TPS, span: 3, most: 220 };
/** Tiles a second, and how many carts a train is worth, from the Steam Age on. */
const SPEED = [3.6, 5.2, 8, 12], LOAD = [1.4, 1.6, 1.8, 2], era = (S, l) => Math.max(5, Math.min(8, Math.max(S.players[l.p].charter, S.players[l.q].charter)));
export const isTrack = (e) => !!e && !e.unit && !!BUILDINGS[e.type].track;
const DX = [1, 0, -1, 0, 1, -1, -1, 1], DY = [0, 1, 0, -1, 1, 1, -1, -1], WET = (t) => t === T.RIVER || t === T.REEDS, FAR = 1e9;

/** Which piece of the railway may be laid on a tile: 'rail', 'railbridge' or nothing. Trees make room for it. */
export function pieceOn(S, x, y) {
  if (x < 1 || y < 1 || x >= S.N - 1 || y >= S.N - 1) return ''; const i = y * S.N + x, t = S.terrain[i]; if (S.at[i] || (S.nodeK[i] && S.nodeK[i] !== K.TREE) || t === T.ROCK || abyss(t)) return ''; if (!WET(t)) return 'rail';
  for (let b = y - RAIL.span; b <= y + RAIL.span; b++) for (let a = x - RAIL.span; a <= x + RAIL.span; a++) if (a >= 0 && b >= 0 && a < S.N && b < S.N) { const q = S.terrain[b * S.N + a]; if (!WET(q) && !abyss(q) && q !== T.ROCK) return 'railbridge'; } return '';
}
/** Walks outwards from some tiles until one is good enough. cost(from, to, k) = what a step costs, 0 = not that way. Straight on is preferred. */
function search(S, starts, cost, goal) {
  const N = S.N, D = new Int32Array(N * N).fill(FAR), from = new Int32Array(N * N).fill(-1), way = new Int8Array(N * N).fill(-1), ring = Array.from({ length: 256 }, () => []); let left = 0; for (const i of starts) if (D[i]) { D[i] = 0; ring[0].push(i); left++; }
  for (let c = 0; left > 0; c++) {
    const b = ring[c & 255]; if (!b.length) continue; const now = b.splice(0); left -= now.length;
    for (const i of now) {
      if (D[i] !== c) continue; if (goal(i)) { const out = []; for (let k = i; k >= 0; k = from[k]) out.push(k); return out.reverse(); } const x = i % N, y = (i - x) / N;
      for (let k = 0; k < 8; k++) { const nx = x + DX[k], ny = y + DY[k]; if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue; const n = ny * N + nx, w = cost(i, n, k); if (!w) continue; const v = c + w; if (v < D[n]) { D[n] = v; from[n] = i; way[n] = k; ring[v & 255].push(n); left++; } else if (v === D[n] && way[i] === k && way[n] !== k && c < v) { from[n] = i; way[n] = k; } }
    }
  } return null;
}
/** The tiles round a building. */
function round(S, b) { const out = [], n = b.size; for (let y = b.ty - 1; y <= b.ty + n; y++) for (let x = b.tx - 1; x <= b.tx + n; x++) if ((x < b.tx || y < b.ty || x >= b.tx + n || y >= b.ty + n) && x >= 0 && y >= 0 && x < S.N && y < S.N) out.push(y * S.N + x); return out; }
const market = (e) => !!e && e.type === 'market' && e.done && e.hp > 0 && !e.sky, mates = (S, p, q) => S.players[p].team === S.players[q].team, far = (a, b) => { const dx = a.x - b.x, dy = a.y - b.y; return Math.sqrt(dx * dx + dy * dy); };
/** Markets of friends this one could be joined to, the nearest first. */
export const partners = (S, m) => S.ents.filter((e) => e !== m && market(e) && mates(S, e.p, m.p) && far(e, m) >= RAIL.near).sort((a, b) => far(a, m) - far(b, m) || a.id - b.id);
/** Whether a train already runs from here, or stands because of a gap. */
export const joined = (S, id) => S.lines.find((l) => l.a === id || l.b === id) || null;

/**
 * The best way for a track from a to b, each a market or a tile { x, y }: round woods and houses, up gentle slopes only, and over rivers where they are narrow.
 * Track that is there already is used again. Answers [{ x, y, type, has }], or null when there is no way.
 */
export function route(S, p, a, b) {
  const N = S.N, L = S.lift, kind = new Map(), what = (i) => { let k = kind.get(i); if (k === undefined) { const e = S.byId.get(S.at[i]); k = isTrack(e) && mates(S, e.p, p) ? 'has' : pieceOn(S, i % N, (i / N) | 0); kind.set(i, k); } return k; };
  const ends = (o) => (o.type === 'market' ? round(S, o) : [(o.y | 0) * N + (o.x | 0)]).filter((i) => i >= 0 && i < N * N && what(i)), starts = ends(a), goals = new Set(ends(b)); if (!starts.length || !goals.size) return null; if (a.type === 'market' && b.type === 'market') { const c = (i) => { const x = i % N + 0.5 - b.x, y = ((i / N) | 0) + 0.5 - b.y; return x * x + y * y; }; starts.sort((i, k) => c(i) - c(k) || i - k); }
  const way = search(S, starts, (i, n, k) => { const w = what(n); if (!w) return 0; const rise = L ? Math.abs(L[i] - L[n]) : 0; if (rise > 3) return 0; if (k > 3) { const x = i % N, y = (i - x) / N; for (const q of [y * N + x + DX[k], (y + DY[k]) * N + x]) if (!what(q)) return 0; } const long = k > 3 ? 14 : 10; return w === 'has' ? long * 0.4 | 0 : long + rise * 7 + (w === 'railbridge' ? 34 : S.nodeK[n] ? 16 : 0); }, (i) => goals.has(i));
  return way && way.map((i) => { const w = what(i), has = w === 'has'; return { x: i % N, y: (i / N) | 0, type: has ? S.byId.get(S.at[i]).type : w, has }; });
}

/** Where on its way a train is: s tiles from the first market. */
export function spot(S, l, s) { const N = S.N, w = l.way; let i = 1; while (i < w.length - 1 && l.at[i] < s) i++; const a = w[i - 1], b = w[i] ?? a, k = l.at[i] > l.at[i - 1] ? Math.min(1, Math.max(0, (s - l.at[i - 1]) / (l.at[i] - l.at[i - 1]))) : 0, ax = a % N, ay = (a - ax) / N, bx = b % N, by = (b - bx) / N; return { x: ax + (bx - ax) * k + 0.5, y: ay + (by - ay) * k + 0.5 }; }
const ruler = (S, way) => { const N = S.N, at = [0]; for (let i = 1; i < way.length; i++) { const x = way[i] % N - way[i - 1] % N, y = ((way[i] / N) | 0) - ((way[i - 1] / N) | 0); at.push(at[i - 1] + (x && y ? 1.4142 : 1)); } return at; };
const tell = (S, l, k, more = {}) => { for (const p of new Set([l.p, l.q])) S.events.push({ k, p, id: l.id, ...more }); };

/** Which markets are joined by finished track. A line that is whole stays as it is. */
function relink(S) {
  if (!S.lines.length && !S.ents.some(isTrack)) return; const N = S.N, tracks = new Map(), stalls = []; for (const e of S.ents) if (isTrack(e) && e.done && e.hp > 0) tracks.set(e.ty * N + e.tx, S.players[e.p].team); else if (market(e)) stalls.push(e);
  const fits = (i, team) => tracks.get(i) === team, by = (b, i) => { const x = i % N, y = (i - x) / N; return x >= b.tx - 1 && y >= b.ty - 1 && x <= b.tx + b.size && y <= b.ty + b.size; };
  const join = (a, goal) => { const team = S.players[a.p].team; return search(S, round(S, a).filter((i) => fits(i, team)), (i, n, k) => (fits(n, team) ? (k > 3 ? 14 : 10) : 0), goal); };
  const live = []; for (const l of S.lines) {
    const a = S.byId.get(l.a), b = S.byId.get(l.b); if (!market(a) || !market(b) || !mates(S, a.p, b.p)) { if (!l.cut) tell(S, l, 'railcut', spot(S, l, l.s)); continue; } l.p = a.p; l.q = b.p; const team = S.players[a.p].team;
    if (!by(a, l.way[0]) || !by(b, l.way.at(-1)) || l.way.some((i) => !fits(i, team))) { const way = join(a, (i) => by(b, i)); if (way) { l.way = way; l.at = ruler(S, way); l.s = l.ps = 0; l.to = 1; l.wait = RAIL.wait; } else { if (!l.cut) { l.cut = true; tell(S, l, 'railcut', spot(S, l, l.s)); } live.push(l); continue; } }
    if (l.cut) { l.cut = false; tell(S, l, 'railon', spot(S, l, 0)); } live.push(l);
  }
  const taken = new Set(live.filter((l) => !l.cut).flatMap((l) => [l.a, l.b])); for (const a of stalls) {
    if (taken.has(a.id)) continue; const team = S.players[a.p].team; let best = null, most = 0, short = false; for (const b of stalls) { if (b === a || taken.has(b.id) || S.players[b.p].team !== team) continue; const d = far(a, b); if (d <= most) continue; const way = join(a, (i) => by(b, i)); if (!way) continue; if (d < RAIL.near) { short = true; continue; } best = { b, way }; most = d; }
    if (!best) { const P = S.players[a.p]; if (short && S.tick - (P.railshort ?? -9999) > 1200) { P.railshort = S.tick; S.events.push({ k: 'railshort', p: a.p, x: a.x, y: a.y }); } continue; }
    const { b, way } = best, l = { id: S.nextId++, p: a.p, q: b.p, a: a.id, b: b.id, way, at: ruler(S, way), s: 0, ps: 0, to: 1, wait: RAIL.wait, cut: false, gone: 0 }; taken.add(a.id); taken.add(b.id); for (let i = live.length - 1; i >= 0; i--) if (live[i].cut && [l.a, l.b].some((k) => k === live[i].a || k === live[i].b)) live.splice(i, 1); live.push(l); tell(S, l, 'rail', { x: a.x, y: a.y });
  }
  S.lines = live;
}
/** What a train brings from one market to the other, for the player p. */
export const freight = (S, l, haul) => { const a = S.byId.get(l.a), b = S.byId.get(l.b), d = a && b ? far(a, b) : 0; return Math.round((d * d / 90 + d * 0.35) * haul * LOAD[era(S, l) - 5]); };
/** Once a step: trains wait, run and pay. haul(p) = what trade is worth to a player. */
export function trains(S, haul) {
  if (S.tick % 20 === 0) relink(S);
  for (const l of S.lines) {
    l.ps = l.s; if (l.cut) continue; if (l.gone) { if (S.tick < l.gone) continue; l.gone = 0; l.s = l.ps = 0; l.to = 1; l.wait = RAIL.wait; }
    if (l.wait > 0) { if (!works(S.byId.get(l.a) || {}) || !works(S.byId.get(l.b) || {})) continue; if (--l.wait) continue; const q = spot(S, l, l.s); tell(S, l, 'depart', { ...q, age: era(S, l) }); }
    const long = l.at.at(-1), top = SPEED[era(S, l) - 5], room = Math.min(l.s, long - l.s), v = top * Math.min(1, 0.10 + Math.sqrt(Math.max(0, room) / (top * 1.15))) / TPS; l.s += v * l.to; if (l.s > 0.02 && l.s < long - 0.02) continue;
    if (l.to > 0 ? l.s < long - 0.02 : l.s > 0.02) continue; const m = S.byId.get(l.to > 0 ? l.b : l.a); l.s = l.to > 0 ? long : 0; l.to = -l.to; l.wait = RAIL.wait; if (!m) continue; for (const p of new Set([l.p, l.q])) { const n = freight(S, l, haul(p)), P = S.players[p]; P.res[3] += n; P.tally.gathered += n; S.events.push({ k: 'trade', p, x: m.x, y: m.y, n, rail: true }); }
  }
}
/** The middle of a train, which stands with its whole length on the track. */
export const middle = (l, s = l.s) => { const way = l.at.at(-1), long = Math.min(RAIL.long, way); return long / 2 + (way ? s / way : 0) * (way - long); };
/** A piece of track is gone: the line stops at once, and a train that is on it is lost. */
export function broken(S, e) { const i = e.ty * S.N + e.tx; for (const l of S.lines) { const k = l.way.indexOf(i); if (k < 0) continue; const m = middle(l), hit = !l.gone && Math.abs(l.at[k] - m) < RAIL.long / 2 + 0.3, q = spot(S, l, m); if (!l.cut) { l.cut = true; tell(S, l, 'railcut', { x: e.x, y: e.y }); } if (hit) { l.gone = S.tick + RAIL.gone; S.events.push({ k: 'derail', p: l.p, q: l.q, id: l.id, ...q, age: era(S, l) }); } } }
