// A place marked for the others: who hears it, how often it can ring, that allied computers go there, and that a match goes on the same after it was packed. And the mouse at the edge.
import { describe, it, expect } from 'vitest';
import { createSim, step, fingerprint } from '../src/sim/sim.js';
import { pack, unpack } from '../src/net/snap.js';
import { addUnit, soldier } from '../src/sim/sim.js';

const setup = () => ({ seed: 11, size: 'small', map: 'openmarch', age: 3, players: [{ name: 'Ann', realm: 0, team: 0 }, { name: 'Bot', realm: 1, team: 0, ai: 2 }, { name: 'Foe', realm: 2, team: 1, ai: 2 }] });
const run = (S, n, cmds = []) => { const all = []; for (let i = 0; i < n; i++) { step(S, i ? [] : cmds); all.push(...S.events); } return all; };

describe('the chime', () => {
  it('rings once for whoever it is meant for, and not again at once', () => {
    const S = createSim(setup()); const a = run(S, 1, [{ k: 'chime', p: 0, x: 20.5, y: 21, to: 'team' }]).filter((e) => e.k === 'chime'); expect(a).toEqual([{ k: 'chime', p: 0, x: 20.5, y: 21, all: false }]);
    expect(run(S, 5, [{ k: 'chime', p: 0, x: 22, y: 21, to: 'all' }]).some((e) => e.k === 'chime')).toBe(false); run(S, 40); expect(run(S, 1, [{ k: 'chime', p: 0, x: 22, y: 21, to: 'all' }]).find((e) => e.k === 'chime').all).toBe(true);
  });
  it('takes nothing that is not a place on the land', () => { const S = createSim(setup()); for (const c of [{ x: -1, y: 3 }, { x: 3, y: S.N + 1 }, { x: 'a', y: 3 }, { x: NaN, y: 3 }, {}]) expect(run(S, 1, [{ k: 'chime', p: 0, to: 'all', ...c }]).some((e) => e.k === 'chime')).toBe(false); });
  it('brings the soldiers of an allied computer to the place, and nobody of the other side', () => {
    const S = createSim(setup()), hall = S.ents.find((e) => e.type === 'hall' && e.p === 1), mine = S.ents.find((e) => e.type === 'hall' && e.p === 0); for (let i = 0; i < 8; i++) addUnit(S, 1, 'warden', hall.x + 3 + (i % 4) * 0.5, hall.y + 3 + (i >> 2) * 0.5); run(S, 30);
    const at = { x: mine.x + 4, y: mine.y + 4 }, far = () => { const u = S.ents.filter((e) => e.unit && e.p === 1 && soldier(e) && e.hp > 0); return u.reduce((s, e) => s + Math.hypot(e.x - at.x, e.y - at.y), 0) / u.length; }, before = far(), said = run(S, 60, [{ k: 'chime', p: 0, ...at, to: 'team' }]).filter((e) => e.k === 'heed'); expect(said.length).toBe(1); expect(said[0].p).toBe(1); expect(said[0].n).toBeGreaterThan(5); run(S, 20 * 40); expect(far()).toBeLessThan(before * 0.5);
  });
  it('is remembered in the picture of a match', () => { const s = setup(), S = createSim(s); run(S, 100); run(S, 3, [{ k: 'chime', p: 0, x: 20, y: 21, to: 'team' }]); const Q = unpack(pack(S), s); S.paths?.clear?.(); run(S, 400, [{ k: 'look' }]); run(Q, 400, [{ k: 'look' }]); expect(fingerprint(Q)).toBe(fingerprint(S)); });
});
