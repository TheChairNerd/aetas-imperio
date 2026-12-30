// The last weapons: how far a missile reaches, the count before it leaves, the six small ones of a nuclear submarine, the Radar that hears it, and the bombers.
import { describe, it, expect } from 'vitest';
import { createSim, step, stat, apply, addUnit, addBuilding, hidden, canPay, fingerprint, RADAR_EARS } from '../src/sim/sim.js';
import { TPS, UNITS } from '../src/sim/data.js';
import { T, K, saveLand } from '../src/sim/map.js';
import { NUKES, SIX, COUNT, nukeReach, works } from '../src/sim/state.js';
import { pack, unpack } from '../src/net/snap.js';

const N = 120;
/** Land above, a sea below y = 60, very deep from y = 90 on. */
const coast = () => { const terrain = new Uint8Array(N * N); for (let y = 60; y < N - 2; y++) for (let x = 0; x < N; x++) terrain[y * N + x] = y > 90 ? T.DEEP : T.LAKE; return { N, name: 'Coast', seed: 5, terrain, nodeK: new Uint8Array(N * N), starts: [{ x: 14, y: 14 }, { x: 104, y: 14 }] }; };
const setup = (age = 7, o = {}) => ({ seed: 5, land: saveLand(coast()), winter: 'none', age, cheats: true, players: [{ realm: 'vessany', name: 'a' }, { realm: 'korrund', name: 'b' }], ...o });
const match = (age, o) => { const S = createSim(setup(age, o)); for (const P of S.players) { P.res = [9999, 9999, 9999, 9999]; P.chose = true; } for (const e of S.ents) if (e.p < 0) e.hp = 0; step(S, []); return S; };
const run = (S, n, cmds = []) => { const ev = []; for (let i = 0; i < n; i++) { step(S, i ? [] : cmds); ev.push(...S.events.map((e) => ({ ...e, tick: S.tick }))); } return ev; };
const learn = (S, p, ...l) => { for (const t of l) S.players[p].techs[t] = true; S.players[p].stats = {}; };
const boat = (S, p, x, y) => { learn(S, p, 'submarine2'); const u = addUnit(S, p, 'submarine', x, y); u.stance = 3; return u; };

describe('a missile base', () => {
  it('does not reach the other end of the land', () => { const S = match(), b = addBuilding(S, 0, 'missiles', 20, 20, true); b.armed = 'fm'; expect(nukeReach(S, b)).toBe(NUKES.fm.range); expect(apply(S, { p: 0, k: 'launch', ids: [b.id], x: 104, y: 14 })).toBe(false); expect(b.aim).toBeFalsy(); expect(apply(S, { p: 0, k: 'launch', ids: [b.id], x: 60, y: 22 })).toBe(true); });
  it('counts down ten seconds, tells everybody, and only then lets it go', () => {
    const S = match(), b = addBuilding(S, 0, 'missiles', 20, 20, true); b.armed = 'fm'; const ev = run(S, COUNT * TPS - 1, [{ k: 'launch', p: 0, ids: [b.id], x: 60, y: 22 }]); expect(ev.filter((e) => e.k === 'count')).toHaveLength(1); expect(ev.find((e) => e.k === 'count')).toMatchObject({ p: 0, id: b.id, x: b.x }); expect(S.nukes).toHaveLength(0); expect(S.defcon).toBe(0);
    const more = run(S, 3); expect(more.some((e) => e.k === 'launch')).toBe(true); expect(S.nukes).toHaveLength(1); expect(b.armed).toBe(''); expect(b.aim).toBe(null); expect(S.defcon).toBeGreaterThan(0);
  });
  it('can be told to stop until the last second, and keeps its missile', () => { const S = match(), b = addBuilding(S, 0, 'missiles', 20, 20, true); b.armed = 'fm'; run(S, 190, [{ k: 'launch', p: 0, ids: [b.id], x: 60, y: 22 }]); expect(apply(S, { p: 1, k: 'abort', ids: [b.id] })).toBe(false); expect(apply(S, { p: 0, k: 'abort', ids: [b.id] })).toBe(true); expect([b.armed, b.aim]).toEqual(['fm', null]); expect(run(S, 60).some((e) => e.k === 'launch')).toBe(false); expect(apply(S, { p: 0, k: 'launch', ids: [b.id], x: 60, y: 22 })).toBe(true); });
  it('never lets it go when it falls before the count is over', () => { const S = match(), b = addBuilding(S, 0, 'missiles', 20, 20, true); b.armed = 'fm'; run(S, 150, [{ k: 'launch', p: 0, ids: [b.id], x: 60, y: 22 }]); b.hp = 0; expect(run(S, 100).some((e) => e.k === 'launch')).toBe(false); expect(S.nukes).toHaveLength(0); });
  it('goes on counting for somebody who comes to watch', () => { const o = setup(), S = match(), b = addBuilding(S, 0, 'missiles', 20, 20, true); b.armed = 'fm'; run(S, 100, [{ k: 'launch', p: 0, ids: [b.id], x: 60, y: 22 }]); step(S, [{ k: 'look', p: 0 }]); const C = unpack(pack(S), o); S.ver++; C.ver = S.ver; run(S, 150); run(C, 150); expect(C.nukes).toHaveLength(1); expect(fingerprint(C)).toBe(fingerprint(S)); });
});

describe('a nuclear submarine', () => {
  it('has to be loaded at a dock, for a price', () => {
    const S = match(), d = addBuilding(S, 0, 'harbour', 40, 58, true), u = boat(S, 0, 60.5, 75.5), gold = S.players[0].res[3]; expect(u.armed).toBeFalsy(); expect(apply(S, { p: 0, k: 'launch', ids: [u.id], x: 60, y: 55 })).toBe(false); expect(apply(S, { p: 0, k: 'load', ids: [u.id] })).toBe(true); expect(S.players[0].res[3]).toBe(gold - SIX.cost[3]); expect(apply(S, { p: 0, k: 'load', ids: [u.id] })).toBe(false);
    const ev = run(S, 1500); expect(u.armed).toBe('fm'); expect(u.taking).toBe(null); expect(ev.filter((e) => e.k === 'armed' && e.sub)).toHaveLength(1); expect(Math.hypot(u.x - d.x, u.y - d.y)).toBeLessThan(5);
  });
  it('gives the price back when the loading is called off, and finds no dock where there is none', () => { const S = match(), u = boat(S, 0, 60.5, 75.5); expect(apply(S, { p: 0, k: 'load', ids: [u.id] })).toBe(false); addBuilding(S, 0, 'harbour', 40, 58, true); const was = S.players[0].res.slice(); apply(S, { p: 0, k: 'load', ids: [u.id] }); run(S, 40); const P = S.players[0], got = P.res.slice(); expect(apply(S, { p: 0, k: 'unload', ids: [u.id] })).toBe(true); expect(P.res[3] - got[3]).toBe(SIX.cost[3]); expect(P.res[3]).toBeGreaterThanOrEqual(was[3]); expect(u.taking).toBe(null); });
  it('comes up near the enemy, counts down where everybody can reach it, and sends six that scatter', () => {
    const S = match(), u = boat(S, 0, 100.5, 100.5); u.armed = 'fm'; const home = addBuilding(S, 1, 'cottage', 100, 50, true); run(S, 8); expect(u.under).toBe(true); let up = 0; step(S, [{ k: 'launch', p: 0, ids: [u.id], x: 101, y: 51 }]); expect(S.nukes).toHaveLength(0); let n = 0; while (!u.aim && n++ < 2500) step(S, []); expect(u.aim).toBeTruthy(); expect(Math.hypot(u.x - 101, u.y - 51)).toBeLessThanOrEqual(SIX.range); expect(hidden(S, u, 1)).toBe(false);
    const x = u.x; for (let i = 0; i < COUNT * TPS - 3; i++) { step(S, i === 5 ? [{ k: 'go', p: 0, ids: [u.id], x: 60, y: 100 }] : []); if (!u.under) up++; } expect(up).toBe(COUNT * TPS - 3); expect(u.x).toBe(x); expect(S.nukes).toHaveLength(0); const ev = run(S, 6); expect(ev.filter((e) => e.k === 'launch')).toHaveLength(1); expect(S.nukes).toHaveLength(6); expect(u.armed).toBe('');
    const at = S.nukes.map((m) => [m.hx, m.hy]); for (const [a, b] of at) expect(Math.hypot(a - 101, b - 51)).toBeLessThan(SIX.area + 1.6); let least = 99; at.forEach((p, i) => at.slice(i + 1).forEach((q) => { least = Math.min(least, Math.hypot(p[0] - q[0], p[1] - q[1])); })); expect(least).toBeGreaterThan(1.5); const all = run(S, 300); expect(all.filter((e) => e.k === 'nuke' && e.small)).toHaveLength(6); expect(home.hp).toBeLessThan(stat(S, 1, 'cottage').hp);
  });
  it('that is sunk while it counts takes all six with it', () => { const S = match(), u = boat(S, 0, 100.5, 62.5); u.armed = 'fm'; run(S, 60, [{ k: 'launch', p: 0, ids: [u.id], x: 101, y: 51 }]); expect(u.aim).toBeTruthy(); u.hp = 0; expect(run(S, 300).some((e) => e.k === 'launch' || e.k === 'nuke')).toBe(false); });
  it('says so when no water is near enough', () => { const S = match(), u = boat(S, 0, 60.5, 75.5); u.armed = 'fm'; const ev = run(S, 5, [{ k: 'launch', p: 0, ids: [u.id], x: 60, y: 20 }]); expect(ev.some((e) => e.k === 'toofar')).toBe(true); expect([u.order.k, u.armed]).toEqual(['idle', 'fm']); });
  it('is found by a Radar, but only close by', () => { for (const [age, d, found] of [[7, 5, true], [7, RADAR_EARS + 6, false], [6, 5, false]]) { const S = match(age); addBuilding(S, 1, 'outpost', 60, 57, true); const u = addUnit(S, 0, 'submarine', 60.5, 58 + d); u.stance = 3; const ev = run(S, 30); expect([age, d, !hidden(S, u, 1)]).toEqual([age, d, found]); expect(ev.filter((e) => e.k === 'sonar').length).toBe(found ? 1 : 0); if (found) expect(ev.find((e) => e.k === 'sonar')).toMatchObject({ p: 0, team: 1, id: u.id }); } });
});

describe('bombers', () => {
  it('drop on a house and on what stands next to it, reach those inside, and fly home for more', () => {
    const S = match(), air = addBuilding(S, 0, 'airfield', 30, 30, true), keep = addBuilding(S, 1, 'keep', 60, 30, true), hut = addBuilding(S, 1, 'cottage', 65, 31, true), u = addUnit(S, 0, 'bomber', 50, 32), full = keep.hp, small = hut.hp, men = [0, 1, 2].map((i) => addUnit(S, 1, 'trooper', 58 - i * 0.5, 36)); for (const m of men) { m.in = keep.id; keep.guests.push(m.id); } keep.cd = 1e6;
    const ev = run(S, 260, [{ k: 'go', p: 0, ids: [u.id], id: keep.id }]); expect(ev.filter((e) => e.k === 'land' && e.kind === 'thermo')).toHaveLength(2); expect(keep.hp).toBeLessThan(full - 400); expect(hut.hp).toBeLessThan(small); expect(men[0].hp).toBeLessThan(stat(S, 1, 'trooper').hp); expect(u.order.k).toBe('rearm'); expect(u.spent).toBe(UNITS.bomber.bombs);
    const later = run(S, 1200); expect(later.filter((e) => e.k === 'land' && e.kind === 'thermo').length).toBeGreaterThanOrEqual(2); expect(air.hp).toBeGreaterThan(0);
  });
  it('burn down the trees around, and cannot hit what flies', () => { const S = match(); for (let y = 20; y < 30; y++) for (let x = 60; x < 70; x++) { S.nodeK[y * N + x] = K.TREE; S.nodeA[y * N + x] = 80; } S.ver++; const u = addUnit(S, 0, 'bomber', 58, 25), f = addUnit(S, 1, 'flyer', 50, 25); f.stance = 3; learn(S, 0, 'targeting'); run(S, 2, [{ k: 'go', p: 0, ids: [u.id], id: f.id }]); expect(u.order.k).not.toBe('attack'); run(S, 200, [{ k: 'go', p: 0, ids: [u.id], x: 65, y: 25, shell: true }]); let left = 0; for (let y = 20; y < 30; y++) for (let x = 60; x < 70; x++) if (S.nodeK[y * N + x]) left++; expect(left).toBeLessThan(95); expect(left).toBeGreaterThan(50); });
  it('hardly get through closed blast doors, and spare nobody of their own', () => { const S = match(8), b = addBuilding(S, 1, 'yard', 60, 30, true), mine = addUnit(S, 0, 'trooper', 63.6, 31.5), u = addUnit(S, 0, 'bomber', 58, 31); mine.stance = 3; b.hid = 2; b.hidAt = -999; const full = b.hp, hp = mine.hp; run(S, 80, [{ k: 'go', p: 0, ids: [u.id], x: 61.5, y: 31.5, shell: true }]); expect(b.hp).toBeLessThan(full); expect(b.hp).toBeGreaterThan(full * 0.9); expect(works(b)).toBe(false); expect(mine.hp).toBeLessThan(hp); expect(mine.hp).toBeGreaterThan(0); });
  it('say so when there is no airfield left', () => { const S = match(), u = addUnit(S, 0, 'bomber', 60, 30); const ev = run(S, 200, [{ k: 'go', p: 0, ids: [u.id], x: 61, y: 30, shell: true }]); u.order = { k: 'rearm', b: 0, n: 0, then: null }; const more = run(S, 5); expect([...ev, ...more].some((e) => e.k === 'nostrip')).toBe(true); });
});

describe('the computer', () => {
  it('builds its base where it reaches somebody, launches from there, and runs at whoever counts down near its army', () => {
    const S = match(7, { players: [{ realm: 'vessany', ai: 'hard' }, { realm: 'korrund' }] }), P = S.players[0]; P.res = [9e4, 9e4, 9e4, 9e4]; for (let i = 0; i < 12; i++) addUnit(S, 0, 'settler', 16 + i, 20); for (let i = 0; i < 24; i++) addUnit(S, 0, 'trooper', 16 + i % 8, 24 + (i / 8 | 0)); for (const [t, x, y] of [['college', 6, 20], ['plant', 22, 6], ['lab', 26, 12]]) addBuilding(S, 0, t, x, y, true); for (let i = 0; i < 6; i++) addBuilding(S, 1, 'cottage', 96 + i % 3 * 3, 20 + (i / 3 | 0) * 3, true);
    S.tick = 9001; let base = null, got = false; for (let i = 0; i < 9000 && !got; i++) { P.res = [9e4, 9e4, 9e4, 9e4]; for (const e of S.ents) if (e.p === 1) e.hp = Math.max(e.hp, 400); else if (e.unit && e.cls !== 'folk' && e.x > 60) e.hp = 0; /* it never throws one on its own army */ step(S, []); base ||= S.ents.find((e) => e.type === 'missiles' && e.p === 0); got = S.events.some((e) => e.k === 'launch' && e.p === 0); } expect(base).toBeTruthy(); expect(base.x).toBeGreaterThan(30); expect(got).toBe(true);
    const foe = addBuilding(S, 1, 'missiles', 34, 34, true); foe.armed = 'co'; for (let i = 0; i < 12; i++) addUnit(S, 0, 'trooper', 40 + i % 4, 40 + (i / 4 | 0)).stance = 3; run(S, 60, [{ k: 'launch', p: 1, ids: [foe.id], x: 16, y: 16 }]); expect(S.ents.filter((e) => e.p === 0 && e.unit && e.order.k === 'attack' && e.order.t === foe.id).length).toBeGreaterThan(5);
  }, 60000);
});
