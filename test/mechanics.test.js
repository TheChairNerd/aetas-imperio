import { describe, it, expect } from 'vitest';
import { createSim, step, stat, apply, canPlace, addUnit, addBuilding, fingerprint } from '../src/sim/sim.js';
import { UNITS, BUILDINGS, TPS, NODE_AMOUNT } from '../src/sim/data.js';
import { T, K, MAPS } from '../src/sim/map.js';

const plain = (o = {}, ps = [{ realm: 'meshet' }, { realm: 'meshet' }]) => { const S = createSim({ seed: 7, players: ps, ...o }); S.terrain.fill(0); S.nodeK.fill(0); S.nodeA.fill(0); S.height.fill(0); S.ver++; for (const e of S.ents) if (e.cls === 'beast') e.hp = 0; step(S); for (const p of S.players) { p.charter = 4; p.res = [5000, 5000, 5000, 5000]; } return S; };
const run = (S, n) => { for (let i = 0; i < n; i++) step(S); return S; };
const until = (S, n, f) => { for (let i = 0; i < n; i++) { if (f()) return true; step(S); } return f(); };
const m = (S) => S.N / 2 | 0;
const built = (S, p, type, x, y) => { const b = addBuilding(S, p, type, x, y, true); if (!b.done) { b.done = true; b.hp = stat(S, p, type).hp; } S.ver++; return b; };
const go = (S, p, us, x, y, more = {}) => apply(S, { p, k: 'go', ids: us.map((u) => u.id), x, y, ...more });

describe('shelter', () => {
  it('takes people in, heals them, adds arrows and lets them out again', () => {
    const S = plain(), t = built(S, 0, 'tower', m(S), m(S)), us = [0, 1, 2, 3, 4, 5].map((i) => addUnit(S, 0, 'fowler', m(S) - 4, m(S) + i * 0.6)); us[0].hp = 5; go(S, 0, us, t.x, t.y, { id: t.id, enter: true }); run(S, 300);
    expect(t.guests).toHaveLength(5); expect(us.filter((u) => u.in)).toHaveLength(5); expect(us[0].hp).toBeGreaterThan(8);
    const foe = addUnit(S, 1, 'warden', t.x + 5, t.y); foe.hold = true; let most = 0; for (let i = 0; i < 80; i++) { step(S); most = Math.max(most, S.shots.length); } expect(most).toBeGreaterThan(3);
    foe.hp = 0; expect(apply(S, { p: 1, k: 'leave', b: t.id })).toBe(false); expect(apply(S, { p: 0, k: 'leave', b: t.id })).toBe(true); expect(t.guests).toHaveLength(0); expect(us.every((u) => !u.in)).toBe(true); for (const u of us) expect(S.paths.open(u.x | 0, u.y | 0, 0)).toBe(true);
  });
  it('spills everybody out alive when it falls', () => { const S = plain(), t = built(S, 0, 'tower', m(S), m(S)), us = [0, 1, 2].map((i) => addUnit(S, 0, 'warden', m(S) - 1.5, m(S) + i * 0.6)); go(S, 0, us, t.x, t.y, { id: t.id, enter: true }); run(S, 120); expect(t.guests).toHaveLength(3); t.hp = 0; run(S, 3); expect(us.every((u) => u.hp > 0 && !u.in)).toBe(true); run(S, 20); go(S, 0, us, m(S) + 5, m(S) + 5); run(S, 200); expect(us.every((u) => u.x > m(S) + 2)).toBe(true); });
  it('answers the bell and sends settlers back to the work they had', () => {
    const S = plain(), h = S.ents.find((e) => e.type === 'hall' && e.p === 0), folk = S.ents.filter((e) => e.p === 0 && e.cls === 'folk'), k = (h.ty + 7) * S.N + h.tx + 7; S.nodeK[k] = K.STONE; S.nodeA[k] = 5000; S.ver++; go(S, 0, folk, h.tx + 7.5, h.ty + 7.5); run(S, 200); expect(folk.every((u) => u.order.k === 'gather' || u.order.k === 'drop')).toBe(true);
    apply(S, { p: 0, k: 'bell', on: true }); run(S, 260); expect(folk.every((u) => u.in === h.id)).toBe(true); apply(S, { p: 0, k: 'bell', on: false }); expect(folk.every((u) => !u.in && u.order.k === 'gather')).toBe(true); run(S, 200); expect(folk.every((u) => u.order.k === 'gather' || u.order.k === 'drop')).toBe(true);
  });
});
describe('friars', () => {
  it('win an enemy over, then need rest', () => { const S = plain(), f = addUnit(S, 0, 'friar', m(S), m(S)), e = addUnit(S, 1, 'ironrider', m(S) + 5, m(S)); e.stance = 3; go(S, 0, [f], e.x, e.y, { id: e.id }); expect(until(S, 500, () => e.p === 0)).toBe(true); expect(f.faith).toBeLessThan(0.1); });
  it('mend their friends', () => { const S = plain(), f = addUnit(S, 0, 'friar', m(S), m(S)), w = addUnit(S, 0, 'warden', m(S) + 2, m(S)); w.hp = 10; run(S, 300); expect(w.hp).toBeGreaterThan(30); expect(f.hp).toBeGreaterThan(0); });
  it('carry a relic home, which then pays silver, and all of them held for a year win', () => {
    const S = plain(), a = built(S, 0, 'abbey', m(S), m(S)), f = addUnit(S, 0, 'friar', m(S) - 3, m(S)); S.relics = [{ id: 1, x: m(S) - 6.5, y: m(S) + 0.5, by: 0, in: 0 }]; go(S, 0, [f], m(S) - 6.5, m(S) + 0.5); expect(until(S, 400, () => f.relic === 1)).toBe(true); go(S, 0, [f], a.x, a.y, { id: a.id }); expect(until(S, 500, () => a.relics === 1)).toBe(true); const s = S.players[0].res[3]; run(S, 200); expect(S.players[0].res[3]).toBeGreaterThan(s + 3); run(S, 45); expect(S.blessed?.team).toBe(S.players[0].team); S.blessed.at = S.tick - S.cal.year; run(S, 45); expect(S.over).toBe(null); S.blessed.at = S.tick - S.cal.year * 2; run(S, 45); expect(S.over).toMatchObject({ how: 'relics' });
  });
});
describe('animals', () => {
  it('stand near everybody at the start, and the same number for each', () => { for (const map of Object.keys(MAPS)) for (const seed of [1, 2]) { const S = createSim({ seed, map, players: [{ realm: 'meshet' }, { realm: 'meshet' }, { realm: 'meshet' }, { realm: 'meshet' }] }); for (const p of S.players) expect(S.ents.filter((e) => e.type === 'sheep' && e.p === p.id), map).toHaveLength(4); expect(S.relics.length, map).toBeGreaterThan(1); } });
  it('are found, slaughtered and brought in as grain', () => { const S = plain(), h = S.ents.find((e) => e.type === 'hall' && e.p === 0), s = addUnit(S, -1, 'sheep', h.tx + 5.5, h.ty + 5.5), u = S.ents.find((e) => e.p === 0 && e.cls === 'folk'); go(S, 0, [u], h.tx + 5, h.ty + 6); expect(until(S, 200, () => s.p === 0)).toBe(true); const g = S.players[0].res[0]; go(S, 0, [u], s.x, s.y, { id: s.id }); expect(until(S, 300, () => s.hp <= 0)).toBe(true); expect(until(S, 1500, () => S.players[0].res[0] > g + 9)).toBe(true); });
  it('run (deer) or fight back (boar)', () => { const S = plain(), u = S.ents.find((e) => e.p === 0 && e.cls === 'folk'); u.x = m(S); u.y = m(S); const d = addUnit(S, -1, 'deer', m(S) + 2, m(S)), b = addUnit(S, -1, 'boar', m(S), m(S) - 6), x = d.x; run(S, 60); expect(d.x).toBeGreaterThan(x + 1); go(S, 0, [u], b.x, b.y, { id: b.id }); run(S, 260); expect(u.hp).toBeLessThan(38); });
});
describe('trade', () => {
  it('pays more between markets that lie further apart', () => {
    const earn = (d) => { const S = plain({}, [{ realm: 'meshet', team: 0 }, { realm: 'meshet', team: 0 }, { realm: 'meshet', team: 1 }]), a = built(S, 0, 'market', 20, 30), b = built(S, 1, 'market', 20 + d, 30), w = addUnit(S, 0, 'trader', 24, 34); go(S, 0, [w], b.x, b.y, { id: b.id }); const s = S.players[0].res[3]; expect(until(S, 4000, () => S.players[0].res[3] > s), 'd ' + d).toBe(true); return S.players[0].res[3] - s; };
    expect(earn(40)).toBeGreaterThan(earn(12) * 3);
  });
  it('lets friends send goods, for a fee', () => { const S = plain({}, [{ realm: 'meshet', team: 0 }, { realm: 'meshet', team: 0 }, { realm: 'meshet', team: 1 }]); expect(apply(S, { p: 0, k: 'gift', to: 1, res: 0, n: 100 })).toBe(false); built(S, 0, 'market', m(S), m(S)); expect(apply(S, { p: 0, k: 'gift', to: 1, res: 0, n: 100 })).toBe(true); expect(S.players[0].res[0]).toBe(4900); expect(S.players[1].res[0]).toBe(5075); expect(apply(S, { p: 0, k: 'gift', to: 2, res: 0, n: 100 })).toBe(false); });
});
describe('behaviour', () => {
  it('follows the stance', () => { const far = (v) => { const S = plain(), a = addUnit(S, 0, 'warden', m(S), m(S)), b = addUnit(S, 1, 'settler', m(S) + 5, m(S)); apply(S, { p: 0, k: 'stance', ids: [a.id], v }); run(S, 60); return a.x - m(S) + (b.hp > 0 ? 0 : 5); }; expect(far(0)).toBeGreaterThan(2); expect(far(1)).toBeLessThan(0.6); expect(far(2)).toBeLessThan(0.2); expect(far(3)).toBeLessThan(0.2); });
  it('patrols back and forth, guards, and marches at the pace of the slowest', () => {
    const S = plain(), a = addUnit(S, 0, 'warden', m(S), m(S)); go(S, 0, [a], m(S) + 6, m(S), { patrol: true }); let far = 0, back = 1e9; for (let i = 0; i < 400; i++) { step(S); far = Math.max(far, a.x); if (far > m(S) + 5) back = Math.min(back, a.x); } expect(far).toBeGreaterThan(m(S) + 5); expect(back).toBeLessThan(m(S) + 1.5);
    const w = addUnit(S, 0, 'warden', m(S), m(S) + 8), r = addUnit(S, 0, 'outrider', m(S), m(S) + 10); go(S, 0, [r], w.x, w.y, { id: w.id, guard: true }); go(S, 0, [w], m(S) + 14, m(S) + 8); run(S, 280); expect(Math.hypot(r.x - w.x, r.y - w.y)).toBeLessThan(4);
    const p = addUnit(S, 0, 'warden', m(S) - 10, m(S) - 10), q = addUnit(S, 0, 'outrider', m(S) - 10, m(S) - 9); go(S, 0, [p, q], m(S) + 6, m(S) - 10); run(S, 120); expect(Math.abs(p.x - q.x)).toBeLessThan(2);
  });
  it('shells the ground, and arrows miss a runner until it is studied', () => {
    const S = plain(), c = addUnit(S, 0, 'stonecaster', m(S), m(S)), e = addUnit(S, 1, 'warden', m(S) + 6, m(S)); e.stance = 3; e.hold = true; go(S, 0, [c], e.x, e.y, { shell: true }); expect(until(S, 400, () => e.hp < 58)).toBe(true);
    const hits = (lead) => { const Q = plain(); if (lead) apply(Q, { p: 0, k: 'study', b: built(Q, 0, 'college', 10, 10).id, tech: 'lead' }), run(Q, 60 * TPS); const b = addUnit(Q, 0, 'fowler', m(Q), m(Q)), r = addUnit(Q, 1, 'outrider', m(Q) + 4, m(Q) - 12); r.stance = 3; b.hold = true; go(Q, 1, [r], m(Q) + 4, m(Q) + 14); run(Q, 260); return 78 - r.hp; }; expect(hits(true)).toBeGreaterThan(5); expect(hits(false)).toBeLessThan(hits(true) * 0.55);
  });
  it('counts high ground', () => { const cut = (up) => { const S = plain(); for (let y = 0; y <= S.N; y++) for (let x = 0; x <= S.N; x++) S.height[y * (S.N + 1) + x] = x > m(S) ? up : 0; const b = addUnit(S, 0, 'fowler', m(S) + 3, m(S)), t = addUnit(S, 1, 'warden', m(S) - 2, m(S)); b.hold = true; t.hold = true; t.stance = 3; run(S, 100); return 58 - t.hp; }; expect(cut(1.2)).toBeGreaterThan(cut(0) * 1.15); expect(cut(-1.2)).toBeLessThan(cut(0) * 0.9); });
});
describe('building sites', () => {
  it('say so when nobody can reach them', () => { const S = plain(), u = S.ents.find((e) => e.p === 0 && e.cls === 'folk'), x = m(S), y = m(S) - 12; for (let j = -3; j < 7; j++) for (let i = -3; i < 7; i++) if (i < -1 || j < -1 || i > 4 || j > 4) S.terrain[(y + j) * S.N + x + i] = T.ROCK; S.ver++; let told = 0; expect(apply(S, { p: 0, k: 'build', type: 'cottage', ids: [u.id], x, y })).toBe(true); for (let i = 0; i < 900; i++) { step(S); told += S.events.filter((e) => e.k === 'noway').length; } expect(told).toBe(1); });
});
describe('fields and walls', () => {
  it('are sown again for timber when they are spent', () => { const S = plain(), u = S.ents.find((e) => e.p === 0 && e.cls === 'folk'), h = S.ents.find((e) => e.type === 'hall' && e.p === 0), f = built(S, 0, 'field', h.tx + 5, h.ty); f.left = 3; go(S, 0, [u], f.x, f.y, { id: f.id }); const t = S.players[0].res[1]; run(S, 900); expect(S.players[0].res[1]).toBeLessThan(t); expect(f.left).toBeGreaterThan(100); });
  it('let a palisade stand at the first charter, and a gate in it open for friends only', () => { const S = plain(); S.players[0].charter = 1; const u = S.ents.find((e) => e.p === 0 && e.cls === 'folk'); expect(apply(S, { p: 0, k: 'build', type: 'wall', ids: [u.id], x: m(S), y: m(S) })).toBe(false); expect(apply(S, { p: 0, k: 'build', type: 'palisade', ids: [u.id], x: m(S), y: m(S) })).toBe(true); const g = built(S, 0, 'picket', m(S) + 3, m(S)); expect(S.paths.open(g.tx, g.ty, S.players[0].team)).toBe(true); expect(S.paths.open(g.tx, g.ty, S.players[1].team)).toBe(false); });
});
describe('ships', () => {
  const sea = () => { const S = plain(); for (let y = 0; y < S.N; y++) for (let x = m(S); x < m(S) + 12; x++) S.terrain[y * S.N + x] = T.LAKE; S.ver++; return S; };
  it('need a harbour on the shore', () => { const S = sea(); expect(canPlace(S, 0, 'harbour', m(S) - 8, m(S))).toBe(false); expect(canPlace(S, 0, 'harbour', m(S) + 4, m(S))).toBe(false); expect(canPlace(S, 0, 'harbour', m(S) - 1, m(S))).toBe(true); const h = built(S, 0, 'harbour', m(S) - 1, m(S)); S.players[0].cap = 99; apply(S, { p: 0, k: 'train', b: h.id, type: 'galley' }); expect(until(S, 1200, () => S.ents.some((e) => e.type === 'galley'))).toBe(true); const g = S.ents.find((e) => e.type === 'galley'); expect(S.terrain[(g.y | 0) * S.N + (g.x | 0)]).toBe(T.LAKE); });
  it('fish, and bring it to the harbour', () => { const S = sea(); built(S, 0, 'harbour', m(S) - 1, m(S)); const b = addUnit(S, 0, 'fishboat', m(S) + 3.5, m(S) + 3.5), k = (m(S) + 6) * S.N + m(S) + 6; S.nodeK[k] = K.FISH; S.nodeA[k] = NODE_AMOUNT[K.FISH]; S.ver++; const g = S.players[0].res[0]; go(S, 0, [b], m(S) + 6.5, m(S) + 6.5); expect(until(S, 2500, () => S.players[0].res[0] > g + 15)).toBe(true); const q = (m(S) + 9) * S.N + m(S) + 6; S.nodeK[k] = 0; S.nodeA[k] = 0; S.nodeK[q] = K.FISH; S.nodeA[q] = 200; S.ver++; run(S, 1500); expect(S.nodeA[q]).toBeLessThan(200); });
  it('carry troops over the water', () => { const S = sea(), c = addUnit(S, 0, 'cog', m(S) + 0.5, m(S) + 0.5), us = [0, 1, 2, 3].map((i) => addUnit(S, 0, 'warden', m(S) - 3, m(S) + i * 0.6)); go(S, 0, us, c.x, c.y, { id: c.id }); expect(until(S, 500, () => c.guests.length === 4)).toBe(true); expect(apply(S, { p: 0, k: 'leave', b: c.id })).toBe(true); go(S, 0, us, c.x, c.y, { id: c.id }); until(S, 500, () => c.guests.length === 4); go(S, 0, [c], m(S) + 11.5, m(S) + 0.5); expect(until(S, 600, () => c.x > m(S) + 10.5)).toBe(true); run(S, 30); apply(S, { p: 0, k: 'leave', b: c.id }); expect(us.every((u) => !u.in && u.x > m(S) + 11)).toBe(true); });
  it('go down with everybody aboard, and lie still in the ice', () => { const S = sea(); for (let k = 0; k < S.N * S.N; k++) if (S.terrain[k] === T.LAKE) S.terrain[k] = T.RIVER; S.ver++; const c = addUnit(S, 0, 'cog', m(S) + 3.5, m(S) + 0.5); S.frozen = true; S.ver++; go(S, 0, [c], m(S) + 9.5, m(S) + 0.5); const x = c.x; run(S, 1); expect(Math.abs(c.x - x)).toBeLessThan(0.05); });
});
describe('kinds of game', () => {
  it('ends a realm with its Regent', () => { const S = createSim({ seed: 4, mode: 'crownguard', players: [{ realm: 'meshet' }, { realm: 'hallin' }] }), r = S.ents.find((e) => e.type === 'regent' && e.p === 1); expect(r).toBeTruthy(); expect(apply(S, { p: 1, k: 'raze', id: r.id })).toBe(false); r.hp = 0; run(S, 45); expect(S.over?.team).toBe(S.players[0].team); });
  it('stays the same on every device with all of it in play', () => { const go2 = () => { const S = createSim({ seed: 12, map: 'sounds', players: [{ realm: 'meshet', ai: 'hard' }, { realm: 'hallin', ai: 'hard' }, { realm: 'vessany', ai: 'normal' }] }); run(S, 6000); return fingerprint(S); }; expect(go2()).toBe(go2()); }, 30000);
});
describe('upgrades', () => { it('make old and new troops better in steps', () => { const S = plain(), y = built(S, 0, 'yard', m(S), m(S)), before = stat(S, 0, 'warden').hp; expect(apply(S, { p: 0, k: 'study', b: y.id, tech: 'guard3' })).toBe(false); expect(apply(S, { p: 0, k: 'study', b: y.id, tech: 'guard2' })).toBe(true); run(S, 50 * TPS); expect(stat(S, 0, 'warden').hp).toBeGreaterThan(before); expect(apply(S, { p: 0, k: 'study', b: y.id, tech: 'guard3' })).toBe(true); }); it('are all reachable', () => { for (const [id, b] of Object.entries(BUILDINGS)) for (const t of b.trains || []) expect(t === 'own' || UNITS[t], id).toBeTruthy(); }); });
