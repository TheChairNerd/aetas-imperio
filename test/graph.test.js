import { describe, it, expect } from 'vitest';
import { createSim, step } from '../src/sim/sim.js';
import { KINDS } from '../src/sim/fall.js';
import { round, rowAt, veiled } from '../src/ui/graph.js';

const four = [0, 1, 0, 1].map((team, i) => ({ name: 'P' + i, realm: 'korrund', team, ai: null }));
describe('the picture of a match', () => {
  it('has round numbers at its side', () => { for (const [most, step] of [[1, 1], [7, 2], [95, 50], [180, 50], [2000, 500], [3900, 1000], [12345, 5000]]) expect(round(most, 4)).toBe(step); });
  it('finds the line a moment belongs to', () => { const at = [0, 300, 600, 900]; expect([-5, 0, 299, 300, 899, 900, 5000].map((t) => rowAt(at, t))).toEqual([0, 0, 0, 1, 2, 3, 3]); });
  it('keeps the other side in the dark while a friend still fights, and only then', () => {
    const S = createSim({ seed: 3, players: four }); expect(veiled(S, 0, 1)).toBe(true); expect(veiled(S, 0, 2)).toBe(false); expect(veiled(S, -1, 1)).toBe(false);
    S.players[0].alive = false; expect(veiled(S, 0, 1)).toBe(true); S.players[2].alive = false; expect(veiled(S, 0, 1)).toBe(false); S.players[2].alive = true; S.over = { team: 1 }; expect(veiled(S, 0, 1)).toBe(false);
  });
  it('has the same number of lines for everybody, however long the match', () => {
    const S = createSim({ seed: 3, size: 'small', players: four }); for (let i = 0; i < 20 * 60 * 4; i++) step(S); const A = S.annals; expect(A.at.length).toBeGreaterThan(10); for (const r of A.rows) { expect(r.length).toBe(KINDS.length); for (const l of r) expect(l.length).toBe(A.at.length); }
  });
});
