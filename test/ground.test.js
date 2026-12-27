// Whatever is built next door, no building may end up under the soil.
import { describe, it, expect } from 'vitest';
import { createSim, canPlace, addBuilding } from '../src/sim/sim.js';
import { BUILDINGS } from '../src/sim/data.js';
import { relief } from '../src/view/land.js';

describe('the ground under buildings', () => {
  for (const map of ['highmoor', 'cliffs', 'fjords', 'openmarch']) it('never rises above a floor: ' + map, () => {
    const S = createSim({ seed: 5, map, players: [{ realm: 'meshet' }, { realm: 'hallin' }] }), H = relief(S), N = S.N, types = Object.keys(BUILDINGS).filter((t) => !BUILDINGS[t].wall && !BUILDINGS[t].gate && !BUILDINGS[t].shore && !BUILDINGS[t].afloat), put = []; let r = 7; const rnd = (n) => (r = (r * 1103515245 + 12345) % 2147483648) % n;
    for (let i = 0; i < 20000 && put.length < 140; i++) { const t = types[rnd(types.length)], n = BUILDINGS[t].size, o = put.length && rnd(5) ? put[rnd(put.length)] : null, k = rnd(4), x = o ? (k === 0 ? o.x + o.n : k === 1 ? o.x - n : o.x + rnd(3) - 1) : rnd(N), y = o ? (k === 2 ? o.y + o.n : k === 3 ? o.y - n : o.y + rnd(3) - 1) : rnd(N); if (!canPlace(S, 0, t, x, y)) continue; addBuilding(S, 0, t, x, y, true); put.push({ x, y, n, h: H.level(x, y, n) }); }
    expect(put.length).toBeGreaterThan(100); for (const p of put) for (let j = 0; j <= 8; j++) for (let i = 0; i <= 8; i++) expect(H.at(p.x + 0.01 + i / 8 * (p.n - 0.02), p.y + 0.01 + j / 8 * (p.n - 0.02))).toBeLessThan(p.h + 0.001);
  });
  it('is given back when a building makes room for another', () => { const S = createSim({ seed: 5, map: 'openmarch', players: [{ realm: 'meshet' }, { realm: 'hallin' }] }), H = relief(S); H.level(40, 40, 3, 0); expect(H.at(41.5, 41.5)).toBeLessThan(0.01); const h = H.level(39, 39, 5); expect(H.at(41.5, 41.5)).toBeCloseTo(h, 4); });
});
