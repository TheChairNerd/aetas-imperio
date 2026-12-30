// The railway: a way for the track, villagers who lay it, the train that pays, and what happens when a piece is missing.
import { describe, it, expect } from 'vitest';
import { createSim, step, apply, addUnit, addBuilding, canPlace, allowed, fingerprint } from '../src/sim/sim.js';
import { TPS } from '../src/sim/data.js';
import { T, K, saveLand } from '../src/sim/map.js';
import { RAIL, route, pieceOn, partners, joined, spot } from '../src/sim/rail.js';
import { pack, unpack } from '../src/net/snap.js';

const N = 96, plain = (draw = () => {}) => { const L = { N, name: 'Plain', seed: 5, terrain: new Uint8Array(N * N), nodeK: new Uint8Array(N * N), lift: new Uint8Array(N * N), starts: [{ x: 10, y: 86 }, { x: 86, y: 86 }, { x: 86, y: 8 }] }; draw(L); return L; };
const setup = (draw, o = {}) => ({ seed: 5, land: saveLand(plain(draw)), winter: 'none', age: 5, cheats: true, players: [{ realm: 'vessany', name: 'a', team: 0 }, { realm: 'korrund', name: 'b', team: o.team ?? 1 }, { realm: 'oyuun', name: 'c', team: 2 }] });
const match = (draw, o) => { const S = createSim(setup(draw, o)); for (const P of S.players) { P.res = [5000, 5000, 5000, 5000]; P.chose = true; } for (const e of S.ents) if (e.p < 0) e.hp = 0; step(S, []); return S; };
const run = (S, n, cmds = []) => { const ev = []; for (let i = 0; i < n; i++) { step(S, i ? [] : cmds); ev.push(...S.events.map((e) => ({ ...e, tick: S.tick }))); } return ev; };
const line = (way) => way.filter((q) => !q.has).map((q) => [q.x, q.y]), ready = (S, p, way) => { for (const q of way) if (!q.has) { if (S.nodeK[q.y * N + q.x]) S.nodeK[q.y * N + q.x] = 0; addBuilding(S, p, q.type, q.x, q.y, true); } };
const two = (S, p = 0, q = 0, x = 60) => [addBuilding(S, p, 'market', 10, 20, true), addBuilding(S, q, 'market', x, 24, true)];

describe('a way for the track', () => {
  it('runs from one market to the other, in one piece and round what stands in between', () => {
    const S = match(), [a, b] = two(S); for (let y = 14; y < 32; y += 3) addBuilding(S, 0, 'cottage', 35, y, true); const w = route(S, 0, a, b); expect(w.length).toBeGreaterThan(40); expect(w.length).toBeLessThan(75); for (let i = 1; i < w.length; i++) expect(Math.max(Math.abs(w[i].x - w[i - 1].x), Math.abs(w[i].y - w[i - 1].y))).toBe(1); for (const q of w) expect(canPlace(S, 0, q.type, q.x, q.y)).toBe(true); expect(w.every((q) => q.type === 'rail')).toBe(true);
  });
  it('cuts through a wood, bridges a narrow river, and stops at cliffs and wide water', () => {
    const wood = match((L) => { for (let y = 0; y < N; y++) for (let x = 38; x < 42; x++) L.nodeK[y * N + x] = K.TREE; }), river = match((L) => { for (let y = 0; y < N; y++) for (let x = 38; x < 43; x++) L.terrain[y * N + x] = T.RIVER; }), ring = (kind) => match((L) => { for (let y = 12; y < 44; y++) for (let x = 48; x < 76; x++) if (x < 53 || x > 70 || y < 17 || y > 38) L.terrain[y * N + x] = kind; }), lake = ring(T.LAKE), rock = ring(T.ROCK);
    expect(route(wood, 0, ...two(wood))).toBeTruthy(); const w = route(river, 0, ...two(river)); expect(w.filter((q) => q.type === 'railbridge').length).toBeGreaterThanOrEqual(5); expect(route(lake, 0, ...two(lake))).toBe(null); expect(route(rock, 0, ...two(rock))).toBe(null); expect(pieceOn(river, 40, 50)).toBe('railbridge'); expect(pieceOn(lake, 50, 25)).toBe('');
  });
  it('climbs slopes but no steps', () => { const S = match((L) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) L.lift[y * N + x] = x < 30 ? 0 : x < 36 ? x - 30 : 6; }), W = match((L) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) L.lift[y * N + x] = x < 32 ? 0 : 6; }); expect(route(S, 0, ...two(S))).toBeTruthy(); expect(route(W, 0, ...two(W))).toBe(null); });
  it('is there from the Steam Age on, and needs a market', () => { const S = match(); run(S, 6); expect(allowed(S, 0, 'rail')).toBe(false); two(S); run(S, 6); expect(allowed(S, 0, 'rail')).toBe(true); S.players[0].charter = 4; expect(allowed(S, 0, 'rail')).toBe(false); });
});

describe('villagers', () => {
  it('lay the whole track, and the first train leaves by itself', () => {
    const S = match(), [a, b] = two(S), us = Array.from({ length: 6 }, (_, i) => addUnit(S, 0, 'settler', 20 + i, 28)), way = route(S, 0, a, b), was = S.players[0].res[1]; run(S, 6); expect(partners(S, a)).toEqual([b]); expect(joined(S, a.id)).toBe(null);
    const ev = run(S, 2400, [{ k: 'build', p: 0, type: 'rail', ids: us.map((u) => u.id), line: line(way) }]); expect(S.players[0].res[1]).toBe(was - way.length * 6); expect(S.ents.filter((e) => e.type === 'rail' && e.done)).toHaveLength(way.length); expect(ev.filter((e) => e.k === 'rail')).toHaveLength(1); expect(joined(S, b.id)).toBeTruthy(); expect(ev.filter((e) => e.k === 'depart').length).toBeGreaterThan(0); expect(us.every((u) => u.order.k !== 'build')).toBe(true);
  });
  it('build a bridge from the bank, and it closes the river to ships', () => {
    const S = match((L) => { for (let y = 0; y < N; y++) for (let x = 38; x < 43; x++) L.terrain[y * N + x] = T.RIVER; for (let y = 60; y < 64; y++) for (let x = 38; x < 43; x++) L.terrain[y * N + x] = T.FORD; }), [a, b] = two(S), us = Array.from({ length: 4 }, (_, i) => addUnit(S, 0, 'settler', 30 + i, 28)); run(S, 6); const way = route(S, 0, a, b), wet = way.filter((q) => q.type === 'railbridge'); expect(S.paths.open(wet[2].x, wet[2].y, 50)).toBe(true); run(S, 4200, [{ k: 'build', p: 0, type: 'rail', ids: us.map((u) => u.id), line: line(way) }]); expect(S.ents.filter((e) => e.type === 'railbridge' && e.done)).toHaveLength(wet.length); expect(S.lines).toHaveLength(1); expect(S.paths.open(wet[2].x, wet[2].y, 50)).toBe(false);
  });
});

describe('the freight train', () => {
  it('brings far more than a trade cart', () => {
    const S = match(undefined, { team: 0 }), [a, b] = two(S, 0, 1); ready(S, 0, route(S, 0, a, b)); const gold = S.players[0].res[3], other = S.players[1].res[3], ev = run(S, 60 * TPS), paid = ev.filter((e) => e.k === 'trade' && e.p === 0); expect(paid.length).toBeGreaterThan(2); expect(S.players[0].res[3] - gold).toBe(paid.reduce((s, e) => s + e.n, 0)); expect(S.players[1].res[3]).toBeGreaterThan(other);
    const C = match(undefined, { team: 0 }), [c, d] = two(C, 0, 1), cart = addUnit(C, 0, 'trader', 16, 26), was = C.players[0].res[3]; run(C, 240 * TPS, [{ k: 'go', p: 0, ids: [cart.id], id: d.id }]); const byCart = (C.players[0].res[3] - was) / 240, byTrain = (S.players[0].res[3] - gold) / 60; expect(byCart).toBeGreaterThan(0); expect(byTrain / byCart).toBeGreaterThan(4); expect(c.id).toBeTruthy();
  });
  it('is faster in every age', () => { const trips = [5, 6, 7, 8].map((age) => { const S = match(), [a, b] = two(S); S.players[0].charter = age; ready(S, 0, route(S, 0, a, b)); return run(S, 80 * TPS).filter((e) => e.k === 'trade').length; }); for (let i = 1; i < 4; i++) expect(trips[i]).toBeGreaterThan(trips[i - 1]); });
  it('does not run to an enemy, nor between two markets next door', () => { const S = match(), [a, b] = two(S, 0, 1); expect(partners(S, a)).toEqual([]); ready(S, 0, Array.from({ length: 46 }, (_, i) => ({ x: 14 + i, y: 25, type: 'rail' }))); run(S, 60); expect(S.lines).toHaveLength(0); expect(b.p).toBe(1); const Q = match(), [c, d] = two(Q, 0, 0, 18); ready(Q, 0, route(Q, 0, c, d)); const ev = run(Q, 60); expect(Q.lines).toHaveLength(0); expect(ev.filter((e) => e.k === 'railshort')).toHaveLength(1); });
  it('stops at a gap, is lost when it is just there, and runs again after the repair', () => {
    const S = match(), [a, b] = two(S), way = route(S, 0, a, b); ready(S, 0, way); run(S, 21); const l = S.lines[0], mid = Math.floor(way.length / 2); while (l.s < l.at[mid]) step(S, []); const at = S.byId.get(S.at[way[mid].y * N + way[mid].x]); at.hp = 0; const ev = run(S, 2); expect(l.cut).toBe(true); expect(ev.filter((e) => e.k === 'railcut')).toHaveLength(1); expect(ev.filter((e) => e.k === 'derail')).toHaveLength(1); const gold = S.players[0].res[3]; run(S, 400); expect(S.players[0].res[3]).toBe(gold);
    const fix = route(S, 0, a, b), miss = line(fix); expect(miss).toHaveLength(1); const u = addUnit(S, 0, 'settler', way[mid].x, way[mid].y + 4), more = run(S, 1200, [{ k: 'build', p: 0, type: 'rail', ids: [u.id], line: miss }]); expect(more.some((e) => e.k === 'railon')).toBe(true); expect(l.cut).toBe(false); expect(more.some((e) => e.k === 'trade')).toBe(true);
  });
  it('is not lost when the gap is somewhere else', () => { const S = match(), [a, b] = two(S), way = route(S, 0, a, b); ready(S, 0, way); run(S, 25); S.byId.get(S.at[way.at(-1).y * N + way.at(-1).x]).hp = 0; expect(run(S, 3).some((e) => e.k === 'derail')).toBe(false); });
  it('ends with its market', () => { const S = match(), [a, b] = two(S); ready(S, 0, route(S, 0, a, b)); run(S, 100); expect(S.lines).toHaveLength(1); b.hp = 0; run(S, 30); expect(S.lines).toHaveLength(0); });
  it('always knows where it is', () => { const S = match(), [a, b] = two(S), way = route(S, 0, a, b); ready(S, 0, way); run(S, 21); const l = S.lines[0], p = spot(S, l, 0), q = spot(S, l, l.at.at(-1)); expect([p.x, p.y]).toEqual([way[0].x + 0.5, way[0].y + 0.5]); expect(q.x).toBeCloseTo(way.at(-1).x + 0.5, 6); });
  it('goes on for somebody who comes to watch', () => { const o = setup(), S = match(), [a, b] = two(S); ready(S, 0, route(S, 0, a, b)); run(S, 230); step(S, [{ k: 'look', p: 0 }]); const C = unpack(pack(S), o); S.ver++; C.ver = S.ver; run(S, 500); run(C, 500); expect(fingerprint(C)).toBe(fingerprint(S)); expect(C.lines).toHaveLength(1); });
});

it('a computer player lays a railway to the market of a friend', () => {
  const S = match(undefined, { team: 0 }), P = S.players[0]; two(S, 0, 1); P.ai = 'normal'; for (let i = 0; i < 24; i++) addUnit(S, 0, 'settler', 12 + (i % 8), 84 + (i / 8 | 0)); let n = 0; while (!S.lines.length && n++ < 9000) { step(S, []); P.res = P.res.map((v) => Math.max(v, 1500)); } expect(S.lines).toHaveLength(1);
});
