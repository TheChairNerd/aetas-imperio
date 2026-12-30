// Who has lost, and when: nobody has to search for the last villager, and a Wonder only counts while it stands.
import { describe, it, expect } from 'vitest';
import { createSim, step, addUnit, addBuilding, fingerprint } from '../src/sim/sim.js';
import { LAST, ROAM } from '../src/sim/fall.js';
import { pack, unpack } from '../src/net/snap.js';
import { TPS } from '../src/sim/data.js';
const SETUP = { seed: 5, map: 'openmarch', winter: 'none', players: [{ realm: 'coast', name: 'a' }, { realm: 'coast', name: 'b' }] }, match = (o = {}) => createSim({ ...SETUP, ...o });
const run = (S, seconds, cmds = []) => { const ev = []; for (let i = 0; i < seconds * TPS; i++) { step(S, i ? [] : cmds); ev.push(...S.events); } return ev; };
const of = (S, p, f = () => true) => S.ents.filter((e) => e.p === p && e.hp > 0 && f(e)), hall = (S, p) => of(S, p, (e) => e.type === 'hall')[0], folk = (S, p) => of(S, p, (e) => e.cls === 'folk'), lose = (l) => { for (const e of [l].flat()) e.hp = 0; }, poor = (S, p) => { S.players[p].res = [0, 0, 0, 0]; };
const army = (S, p) => of(S, p, (e) => e.unit && e.cls !== 'folk' && e.cls !== 'beast');
describe('whoever has nothing left to begin again with', () => {
  it('has lost with one villager, no Town Center and empty stores', () => { const S = match(); run(S, 2); lose(hall(S, 1)); lose(army(S, 1)); lose(folk(S, 1).slice(1)); lose(of(S, 1, (e) => !e.unit)); poor(S, 1); const ev = run(S, 2); expect(ev.find((e) => e.k === 'defeat')).toMatchObject({ p: 1, why: 'lost' }); expect(S.over).toMatchObject({ team: S.players[0].team, how: 'conquest' }); });
  it('has lost with a Town Center, no villager and no food for one', () => { const S = match(); run(S, 2); lose(folk(S, 1)); lose(army(S, 1)); poor(S, 1); expect(run(S, 2).find((e) => e.k === 'defeat')).toMatchObject({ p: 1, why: 'lost' }); });
  it('goes on with a Town Center and food for a villager, or with one already on the way', () => { const S = match(); run(S, 2); lose(folk(S, 1)); lose(army(S, 1)); S.players[1].res = [60, 0, 0, 0]; run(S, 3); expect(S.players[1].alive).toBe(true); expect(S.players[1].last).toBeFalsy(); step(S, [{ k: 'train', p: 1, b: hall(S, 1).id, type: 'settler' }]); expect(S.players[1].res[0]).toBeLessThan(50); run(S, 3); expect(S.players[1].alive).toBe(true); });
  it('is not given up while a friend stands', () => { const S = match({ players: [{ realm: 'coast', team: 0 }, { realm: 'coast', team: 1 }, { realm: 'coast', team: 1 }] }); run(S, 2); lose(folk(S, 1)); lose(army(S, 1)); poor(S, 1); run(S, 3); expect(S.players[1].alive).toBe(true); expect(S.players[1].last.why).toBe('folk'); });
  it('has lost with neither villagers nor a Town Center, whatever else stands', () => { const S = match(); run(S, 2); addUnit(S, 1, 'warden', hall(S, 1).x + 6, hall(S, 1).y); lose(hall(S, 1)); lose(folk(S, 1)); expect(run(S, 2).find((e) => e.k === 'defeat')).toMatchObject({ p: 1, why: 'gone' }); });
});
describe('the last stand', () => {
  const bare = () => { const S = match(); run(S, 2); S.players[1].res = [500, 900, 500, 500]; lose(hall(S, 1)); return S; };
  it('begins with the last Town Center, tells everybody, and ends the realm after two minutes', () => { const S = bare(), ev = run(S, 2); expect(ev.find((e) => e.k === 'last')).toMatchObject({ p: 1, why: 'hall', secs: LAST }); run(S, LAST - 6); expect(S.players[1].alive).toBe(true); const end = run(S, 8); expect(end.find((e) => e.k === 'defeat')).toMatchObject({ p: 1, why: 'clock' }); expect(S.over?.how).toBe('conquest'); });
  it('stands still while a new Town Center grows, not while its site only lies there, and is over when it stands', () => {
    const S = bare(); run(S, 5); const us = folk(S, 1), at = us[0]; let put = null; for (let r = 2; r < 26 && !put; r++) for (let j = -r; j <= r && !put; j++) for (let i = -r; i <= r && !put; i++) { const x = (at.x | 0) + i, y = (at.y | 0) + j; step(S, [{ k: 'build', p: 1, ids: us.map((u) => u.id), type: 'hall', x, y }]); put = of(S, 1, (e) => e.type === 'hall')[0]; } expect(put).toBeTruthy();
    for (let i = 0; i < 40 && !put.progress; i++) run(S, 2); run(S, 2); const left = S.players[1].last.left; run(S, 6); expect(S.players[1].last.left).toBe(left); step(S, [{ k: 'stop', p: 1, ids: us.map((u) => u.id) }]); run(S, 6); expect(S.players[1].last.left).toBeLessThanOrEqual(left - 4);
    step(S, [{ k: 'go', p: 1, ids: us.map((u) => u.id), id: put.id }]); let ev = []; for (let i = 0; i < 160 && !put.done; i++) ev.push(...run(S, 1)); ev.push(...run(S, 2)); expect(put.done).toBe(true); expect(ev.some((e) => e.k === 'risen' && e.p === 1)).toBe(true); expect(S.players[1].last).toBe(null); expect(S.players[1].alive).toBe(true);
  });
  it('goes on for somebody who comes later', () => { const S = bare(); run(S, 20); const Z = unpack(pack(S), SETUP); expect(Z.players[1].last).toEqual(S.players[1].last); for (let i = 0; i < 200; i++) { step(S, []); step(Z, []); } expect(fingerprint(Z)).toBe(fingerprint(S)); expect(Z.players[1].last.left).toBe(S.players[1].last.left); });
  it('gives wanderers time to find a place, and leaves lands without a Town Center alone', () => {
    const S = match({ map: 'wander' }); expect(of(S, 1, (e) => e.type === 'hall')).toEqual([]); run(S, ROAM - 5); expect(S.players[1].last).toBeFalsy(); expect(S.players[1].alive).toBe(true); run(S, 10); expect(S.players[1].last?.why).toBe('hall');
    const L = match(); for (const p of [0, 1]) { lose(hall(L, p)); L.players[p].sat = false; } run(L, 5); expect(L.players.map((p) => [p.alive, !!p.last])).toEqual([[true, false], [true, false]]);
  });
});
describe('a Wonder', () => {
  const holds = (S, p) => { const h = hall(S, p), w = addBuilding(S, p, 'beacon', h.tx + 8, h.ty, true); w.lit = S.tick - S.cal.year + 3 * TPS; return w; };
  it('wins when it has stood for a year', () => { const S = match(); run(S, 2); holds(S, 0); run(S, 5); expect(S.over).toMatchObject({ team: S.players[0].team, how: 'beacon' }); });
  it('does not win when it is torn down in the last second', () => { const S = match(); run(S, 2); const w = holds(S, 0); run(S, 2); w.hp = 0; run(S, 5); expect(S.over).toBeFalsy(); });
  it('does not win for a realm that falls in the same second', () => { const S = match({ players: [{ realm: 'coast' }, { realm: 'coast' }, { realm: 'coast' }] }); run(S, 2); const w = holds(S, 0); w.lit = S.tick - S.cal.year; lose(folk(S, 0)); lose(hall(S, 0)); run(S, 2); expect(S.players[0].alive).toBe(false); expect(S.over).toBeFalsy(); });
});
describe('the annals of a match', () => {
  it('are kept for everybody, whole numbers only, and never grow too long', () => { const S = match({ players: [{ realm: 'coast', ai: 'normal' }, { realm: 'coast', ai: 'normal' }] }); run(S, 60); expect(S.annals.at.length).toBe(4); expect(S.annals.rows.length).toBe(2); expect(S.annals.rows.flat(2).every(Number.isInteger)).toBe(true); expect(S.annals.rows[0].map((r) => r.length)).toEqual([4, 4, 4, 4, 4]); });
});
