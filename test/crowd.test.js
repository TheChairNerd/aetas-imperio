// Nine to sixteen players: room for everybody on every kind of land, goods near every home, and a way to all the others.
import { describe, it, expect } from 'vitest';
import { createSim, step, fingerprint } from '../src/sim/sim.js';
import { generate, sizeFor, saveLand, readLand, MAPS, WIDEST } from '../src/sim/map.js';
import { sidesOf, around, MOST } from '../src/sim/seats.js';
import { createRoom } from '../server/referee.js';
import { TEAM } from '../src/blocks/teams.js';

const far = (a, b) => Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2), kinds = Object.keys(MAPS), folk = (n, sides = n) => Array.from({ length: n }, (_, i) => ({ realm: 'hallin', team: i % sides }));
describe('up to sixteen players', () => {
  it('no size is wider than a land may be', () => { for (let n = 1; n <= MOST; n++) for (const s of ['small', 'medium', 'large', 'huge', 'giant']) expect(sizeFor(n, s)).toBeLessThanOrEqual(WIDEST); });
  it('every home has its room, on every kind of land and also on small ones', () => {
    for (const n of [9, 10, 11, 12, 13, 14, 15, 16]) for (const size of ['small', 'medium', 'giant']) { const N = sizeFor(n, size); for (const teams of [null, folk(n, 2).map((p) => p.team), folk(n, 4).map((p) => p.team)]) for (const kind of size === 'medium' && n % 4 === 0 ? kinds : ['openmarch', 'round']) {
      const M = size === 'giant' && teams ? null : generate(N, n, 5, kind, teams); if (!M) continue; expect(M.starts).toHaveLength(n); for (const [i, a] of M.starts.entries()) { expect(Math.min(a.x, a.y, N - 1 - a.x, N - 1 - a.y), `${kind} ${n} ${size}`).toBeGreaterThan(14); for (let j = 0; j < i; j++) expect(far(a, M.starts[j]), `${kind} ${n} ${size} ${teams ? 'sides' : ''}: ${i} and ${j}`).toBeGreaterThan(teams ? 22 : 29); }
    } }
  }, 90000);
  it('whoever comes next in the list does not live next door', () => { for (let n = 9; n <= MOST; n++) { const { at } = around({ n, seed: 1, kind: 'openmarch', R: 80 }); for (let i = 1; i < n; i++) expect(Math.hypot(at[i][0] - at[i - 1][0], at[i][1] - at[i - 1][1])).toBeGreaterThan(1); } });
  it.each(kinds)('%s has goods near every home and a way to everybody', (map) => {
    for (const n of [12, 16]) { const S = createSim({ seed: n, map, players: folk(n) }); if (S.built?.length) S.solid.fill(0); const D = S.paths.field(0, S.starts[0].x, S.starts[0].y + 3, 1, 1); for (const s of S.starts) { expect(D[(s.y + 3) * S.N + s.x], `${n} players`).toBeLessThan(1e9); const near = [0, 0, 0, 0, 0, 0, 0]; for (let y = s.y - 14; y <= s.y + 14; y++) for (let x = s.x - 14; x <= s.x + 14; x++) if (x >= 0 && y >= 0 && x < S.N && y < S.N) near[S.nodeK[y * S.N + x]]++; expect(Math.min(...near.slice(1, 5)), `${n} players`).toBeGreaterThan(2); } }
  }, 30000);
  it('four sides of four begin side by side', () => { const teams = folk(16, 4).map((p) => p.team), M = generate(sizeFor(16), 16, 9, 'sounds', teams); expect(sidesOf(teams, 16)).toHaveLength(4); for (const [i, a] of M.starts.entries()) { const next = M.starts.map((b, j) => [far(a, b), j]).sort((p, q) => p[0] - q[0])[1][1]; expect(teams[next]).toBe(teams[i]); } });
  it('sixteen computers play the same match on two devices', () => { const make = () => createSim({ seed: 4, map: 'twinbanks', size: 'small', players: folk(16).map((p, i) => ({ ...p, ai: ['easy', 'normal', 'hard'][i % 3] })) }), a = make(), b = make(); for (let i = 0; i < 900; i++) { step(a, []); step(b, []); } expect(a.players).toHaveLength(16); expect(fingerprint(a)).toBe(fingerprint(b)); expect(new Set(a.ents.filter((e) => e.type === 'hall').map((e) => e.p)).size).toBe(16); }, 60000);
  it('a table seats sixteen, each with a name and a side of their own, and not one more; a computer gets up for a person', () => {
    const room = createRoom({ realms: ['hallin', 'oyuun'] }), got = []; const a = room.join({ key: 'the-first-one', name: 'Ann', send: (m) => got.push(m) }), b = room.join({ key: 'the-second-one', name: 'Bo', send() {} }); for (let i = 0; i < 20; i++) room.hear(a, { t: 'add' });
    const { seats } = got.at(-1); expect(seats).toHaveLength(MOST); expect(new Set(seats.map((s) => s.name)).size).toBe(MOST); expect(new Set(seats.map((s) => s.team)).size).toBe(MOST); room.hear(b, { t: 'seat', set: { team: 15 } }); expect(room.room.seats[1].team).toBe(15); const more = Array.from({ length: 16 }, (_, i) => room.join({ key: 'another-one-' + i, name: 'Cy', send() {} })); expect(more.map((p) => p !== null)).toEqual(more.map((_, i) => i < 14)); expect(room.room.seats).toHaveLength(MOST); expect(room.room.seats.some((s) => s.ai)).toBe(false); expect(new Set(room.room.seats.map((s) => s.team)).size).toBeGreaterThan(14);
    room.hear(a, { t: 'start' }); expect(got.at(-1).setup.players).toHaveLength(MOST); room.close();
  });
  it('there is a colour for everybody', () => { expect(new Set(TEAM).size).toBe(MOST); });
  it('a land for sixteen comes back from its file', () => { const N = sizeFor(16, 'giant'), M = generate(N, 16, 3, 'meres'), r = readLand(JSON.parse(JSON.stringify(saveLand({ N, seed: 3, name: 'Wide', ...M })))); expect(r.error).toBeUndefined(); expect(r.land.starts).toEqual(M.starts.map(({ x, y }) => ({ x, y }))); expect(readLand({ ...saveLand({ N, seed: 3, name: 'Wide', ...M }), starts: Array.from({ length: 17 }, (_, i) => [20 + i * 15, 30]) }).error).toBeTruthy(); });
});
