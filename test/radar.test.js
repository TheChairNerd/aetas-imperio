// The Radar: only from the Modern Age on, far but not endless, only what the beam passes over, and without telling what it is.
import { describe, it, expect } from 'vitest';
import { createSim, step, addUnit, addBuilding, fingerprint } from '../src/sim/sim.js';
import { createRadar, TURN, REACH } from '../src/ui/radar.js';

const land = (age = 7, teams = [0, 1]) => { const S = createSim({ seed: 5, map: 'openmarch', size: 'large', age, last: 8, players: teams.map((team) => ({ realm: 'aldermark', team })) }); for (const e of S.ents) if (e.unit) e.hp = 0; for (let i = 0; i < 3; i++) step(S, []); return S; };
const turn = (S, r, n = TURN) => { const got = []; for (let i = 0; i < n; i++) { step(S, []); const w = r.sweep(); if (w) got.push(w); } return got; };

describe('the Radar', () => {
  it('finds what moves far away, once in every turn of the beam, and lets it fade', () => {
    const S = land(), m = S.N / 2, r = createRadar(S, { me: () => 0 }); const post = addBuilding(S, 0, 'outpost', m, m, true), u = addUnit(S, 1, 'trooper', m + 25, m); addUnit(S, 1, 'trooper', m + REACH[7] + 12, m); turn(S, r); expect(r.posts).toEqual([post]); expect(r.blips).toHaveLength(1); expect(Math.hypot(r.blips[0].x - u.x, r.blips[0].y - u.y)).toBeLessThan(0.1); expect(r.blips[0]).toMatchObject({ n: 1, men: 1 });
    const at = r.blips[0].at; turn(S, r); expect(r.blips[0].at - at).toBe(TURN); u.hp = 0; turn(S, r, TURN * 1.2); expect(r.blips).toEqual([]); expect(r.rings()).toEqual([]);
  });
  it('needs the Modern Age and a finished building, works for allies, and says nothing about what is in sight or friendly', () => {
    const old = land(6), a = createRadar(old, { me: () => 0 }); addBuilding(old, 0, 'outpost', old.N / 2, old.N / 2, true); addUnit(old, 1, 'trooper', old.N / 2 + 20, old.N / 2); turn(old, a); expect(a.blips).toEqual([]);
    const S = land(7, [0, 0, 1]), m = S.N / 2, mine = createRadar(S, { me: () => 0 }), ally = createRadar(S, { me: () => 1, seen: () => true }), foe = createRadar(S, { me: () => 2 }), b = addBuilding(S, 1, 'outpost', m, m, false); addUnit(S, 2, 'trooper', m, m - 22); addUnit(S, 0, 'trooper', m, m + 22); turn(S, mine); expect(mine.blips).toEqual([]);
    b.done = true; b.hp = 300; for (let i = 0; i < TURN * 1.1; i++) { step(S, []); mine.sweep(); ally.sweep(); foe.sweep(); } expect(mine.blips).toHaveLength(1); expect(ally.blips).toEqual([]); expect(foe.blips).toEqual([]);
  });
  it('warns of an army near the own buildings, but not again and again, and never touches the match', () => {
    const S = land(), T = land(), m = S.N / 2, r = createRadar(S, { me: () => 0 }); for (const Q of [S, T]) { addBuilding(Q, 0, 'outpost', m, m, true); for (let i = 0; i < 12; i++) addUnit(Q, 1, 'trooper', m + 22 + i % 4, m + (i / 4 | 0)); } const w = turn(S, r, TURN * 4); for (let i = 0; i < TURN * 4; i++) step(T, []); expect(w).toHaveLength(1); expect(Math.hypot(w[0].x - m - 23, w[0].y - m)).toBeLessThan(6); expect(fingerprint(S)).toBe(fingerprint(T));
  });
});
