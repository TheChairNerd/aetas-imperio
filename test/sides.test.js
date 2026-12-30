// Where everybody begins: allies next to each other, with an island or a wall of their own where the land has such things, or anybody anywhere.
import { describe, it, expect } from 'vitest';
import { createSim, step, fingerprint } from '../src/sim/sim.js';
import { generate, sizeFor, saveLand, MAPS, T } from '../src/sim/map.js';
import { seated, sidesOf } from '../src/sim/seats.js';

const far = (a, b) => Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2), kinds = Object.keys(MAPS), sorts = [[0, 0, 1, 1], [0, 1, 0, 1], [0, 0, 1], [0, 1, 1, 1], [0, 0, 1, 1, 2], [0, 1, 0, 1, 0, 1], [0, 0, 0, 0, 1, 1, 1], [0, 1, 2, 3, 0, 1, 2, 3], [0, 0, 0, 0, 1, 1, 1, 1], [0, 1, 1, 1, 1, 1, 1, 1]];
/** Nobody of one side has an enemy between themselves and the next ally: every side is one stretch of the circle. */
const together = (starts, teams) => sidesOf(teams, teams.length).every((s) => { const got = new Set([s[0]]); for (let more = true; more;) { more = false; for (const p of s) if (!got.has(p) && [...got].some((q) => starts.every((e, i) => teams[i] === teams[p] || far(e, starts[p]) > far(starts[q], starts[p])))) { got.add(p); more = true; } } return got.size === s.length; });
/** What can be reached on foot from there. dry: also not through shallow water. */
const walk = (M, N, s, dry) => { const seen = new Uint8Array(N * N), q = [(s.y + 4) * N + s.x]; seen[q[0]] = 1; while (q.length) { const k = q.pop(), x = k % N; for (const m of [x ? k - 1 : -1, x < N - 1 ? k + 1 : -1, k - N, k + N]) if (m >= 0 && m < N * N && !seen[m] && ![T.ROCK, T.LAKE, T.DEEP, T.RIVER, ...(dry ? [T.FORD] : [])].includes(M.terrain[m])) { seen[m] = 1; q.push(m); } } return (p) => !!seen[(p.y + 4) * N + p.x]; };

describe('places to begin', () => {
  it('allies are neighbours on every land, with every share of the sides', () => {
    for (const kind of kinds) for (const teams of sorts) for (const seed of [3, 40]) { const N = sizeFor(teams.length), M = generate(N, teams.length, seed, kind, teams), what = `${kind} ${teams.join('')} ${seed}`; expect(M.starts, what).toHaveLength(teams.length); expect(together(M.starts, teams), what).toBe(true); for (const [i, a] of M.starts.entries()) { expect(Math.min(a.x, a.y, N - 1 - a.x, N - 1 - a.y), what).toBeGreaterThan(11); for (let j = 0; j < i; j++) expect(far(a, M.starts[j]), what).toBeGreaterThan(29); } }
  }, 60000);
  it('also on small lands', () => { for (const teams of sorts) for (const kind of ['sounds', 'walls', 'twinbanks']) expect(together(generate(sizeFor(teams.length, 'small'), teams.length, 9, kind, teams).starts, teams), kind + teams.join('')).toBe(true); }, 60000);
  it('every side has an island of its own where there are islands', () => {
    for (const kind of ['sounds', 'twinisles', 'exodus', 'keys']) for (const teams of sorts) for (const seed of [3, 40]) { if (kind === 'twinisles' && teams.length === 8 && !teams[2]) continue; const N = sizeFor(teams.length), M = generate(N, teams.length, seed, kind, teams); for (const [i, a] of M.starts.entries()) { const dry = walk(M, N, a, true), wade = walk(M, N, a, false); for (const [j, b] of M.starts.entries()) { const what = `${kind} ${teams.join('')} ${seed}: ${i} to ${j}`; if (teams[i] === teams[j]) expect(dry(b), what).toBe(true); expect(wade(b), what).toBe(true); } } }
    const N = sizeFor(4), M = generate(N, 4, 3, 'twinisles', [0, 1, 0, 1]), dry = walk(M, N, M.starts[0], true); expect(M.starts.map(dry)).toEqual([true, false, true, false]); const O = generate(N, 4, 3, 'sounds', [0, 1, 0, 1]); expect(O.starts.map(walk(O, N, O.starts[0], true))).toEqual([true, false, true, false]);
  }, 60000);
  it('neighbours of one side share their wall, and nobody is walled in', () => {
    const teams = [0, 0, 0, 0, 1, 1, 1, 1], S = createSim({ seed: 4, map: 'walls', players: teams.map((team) => ({ realm: 'aldermark', team })) }); expect(S.ents.filter((e) => e.type === 'hall')).toHaveLength(8);
    for (const a of S.players) for (const b of S.players) if (a.team === b.team) { const A = S.starts[a.id], B = S.starts[b.id]; for (const e of S.ents) if (e.type === 'wall' && e.p === a.id && a !== b) expect(Math.abs(e.tx - B.x) < 15 && Math.abs(e.ty - B.y) < 15, `a wall of ${a.id} inside the town of ${b.id}, ${A.x},${A.y}`).toBe(false); }
  });
  it('are anywhere when that is what the host wants, and as ever without allies', () => {
    const at = (teams, spots, seed) => JSON.stringify(generate(120, 4, seed, 'openmarch', teams, spots).starts), pairs = [0, 0, 1, 1]; let apart = 0; for (let s = 1; s < 31; s++) { const [a, b, c] = JSON.parse(at(pairs, 'random', s)); if (far(a, b) > far(a, c) + 5 || far(a, b) > 80) apart++; } expect(apart).toBeGreaterThan(4); expect(apart).toBeLessThan(26);
    for (const s of [1, 2, 3]) { expect(at(pairs, 'teams', s)).toBe(at(pairs, 'teams', s)); expect(at([0, 1, 2, 3], 'teams', s)).toBe(at(null, 'teams', s)); } expect(new Set(Array.from({ length: 12 }, (_, s) => at(pairs, 'teams', s + 1))).size).toBeGreaterThan(5);
  });
  it('a land made by hand brings allies together, and what stands at a place stays there', () => {
    const N = 120, starts = [{ x: 20, y: 20 }, { x: 100, y: 100 }, { x: 24, y: 60 }, { x: 96, y: 60 }], land = saveLand({ N, name: 'Mine', seed: 1, terrain: new Uint8Array(N * N), nodeK: new Uint8Array(N * N), starts, placed: [{ t: 'tower', p: 2, x: 30, y: 66 }, { t: 'yard', p: 3, x: 88, y: 66 }] }), play = (teams, more = {}) => createSim({ seed: 5, land, players: teams.map((team) => ({ realm: 'aldermark', team })), ...more });
    const S = play([0, 0, 1, 1]); expect(together(S.starts, [0, 0, 1, 1])).toBe(true); for (const p of S.players) { const h = S.ents.find((e) => e.p === p.id && e.type === 'hall'); expect(far(h, S.starts[p.id])).toBeLessThan(1); } for (const t of ['tower', 'yard']) { const e = S.ents.find((q) => q.type === t); expect(far(e, S.starts[e.p]), t).toBeLessThan(14); }
    expect(play([0, 1, 2, 3]).starts).toEqual(starts); expect(play([0, 1, 0, 1]).starts).toEqual(starts); expect(seated(starts, 4, [0, 0, 1, 1])).toEqual(seated(starts, 4, [0, 0, 1, 1])); expect(sidesOf([0, 1, 2], 3)).toBeNull();
  });
  it('two devices make the same match of it', () => { const o = { seed: 12, map: 'sounds', players: [0, 1, 0, 1].map((team, i) => ({ realm: ['oyuun', 'tirrash', 'vessany', 'korrund'][i], team, ai: 'hard' })) }, A = createSim(o), B = createSim(o); for (let i = 0; i < 1600; i++) { step(A); step(B); } expect(fingerprint(A)).toBe(fingerprint(B)); }, 30000);
});
