// Rocks and plants that are set down by hand: what they close, that they come back as they were saved, and that nobody walks or builds through them.
import { describe, it, expect } from 'vitest';
import { createSim, step, canPlace, addUnit, fingerprint } from '../src/sim/sim.js';
import { saveLand, readLand } from '../src/sim/map.js';
import { STONES, GREENS, SIZES, isNature, natureName, closes, cos16, sin16 } from '../src/sim/nature.js';
import { word } from './nature.words.js';

const N = 72, plain = (placed = []) => ({ N, name: 'Plain', seed: 5, terrain: new Uint8Array(N * N), nodeK: new Uint8Array(N * N), lift: new Uint8Array(N * N), starts: [{ x: 10, y: 60 }, { x: 60, y: 10 }], placed });
const match = (placed) => { const S = createSim({ seed: 5, land: saveLand(plain(placed)), winter: 'none', players: [{ realm: 'vessany', name: 'a', team: 0 }, { realm: 'korrund', name: 'b', team: 1 }] }); for (const P of S.players) { P.res = [5000, 5000, 5000, 5000]; P.chose = true; } step(S, []); return S; };
const at = (t, x, y, a = 0, s = 10) => ({ t: 'n.' + t, p: -1, x, y, a, s });

describe('rocks and plants of the map editor', () => {
  it('knows its own pieces and nothing else', () => { for (const k of [...Object.keys(STONES), ...Object.keys(GREENS)]) { expect(isNature('n.' + k)).toBe(true); expect(natureName('n.' + k).length).toBeGreaterThan(2); } for (const t of ['n.', 'n.toString', 'n.constructor', 'arch', 'x.arch', null, 7]) expect(isNature(t)).toBe(false); });
  it('has every name in Spanish', () => { for (const q of [...Object.values(STONES), ...Object.values(GREENS)]) expect(word(q.name), q.name).toBeTruthy(); });
  it('turns by sixteenths', () => { for (let a = 0; a < 16; a++) { expect(cos16(a)).toBeCloseTo(Math.cos(a * Math.PI / 8), 4); expect(sin16(a)).toBeCloseTo(Math.sin(a * Math.PI / 8), 4); } });
  it('closes the ground under rock, more under a bigger one, none under plants', () => {
    expect(closes(at('bamboo', 30, 30), N)).toEqual([]); expect(closes(at('slab', 30, 30), N)).toEqual([]); const many = SIZES.map((s) => closes(at('wall', 30, 30, 0, s), N).length); for (let i = 1; i < many.length; i++) expect(many[i]).toBeGreaterThanOrEqual(many[i - 1]); expect(many.at(-1)).toBeGreaterThan(many[0] * 2);
    const flat = closes(at('wall', 30, 30, 0), N), up = closes(at('wall', 30, 30, 4), N), wide = (l) => new Set(l.map((k) => k % N)).size, tall = (l) => new Set(l.map((k) => k / N | 0)).size; expect(wide(flat)).toBeGreaterThan(tall(flat)); expect(tall(up)).toBe(wide(flat)); expect(wide(up)).toBe(tall(flat)); expect(closes(at('wall', 0, 0), N).every((k) => k >= 0 && k < N * N)).toBe(true);
  });
  it('leaves a way through the arch', () => { const c = new Set(closes(at('arch', 30, 30, 0, 13), N)); expect(c.size).toBeGreaterThan(2); for (let y = 27; y < 33; y++) expect(c.has(y * N + 30) && c.has(y * N + 29)).toBe(false); });
  it('comes back from a file as it was, with its direction and size', () => { const list = [at('arch', 30.4, 31.2, 5, 17), at('bamboo', 20, 20, 0, 6), { t: 'sheep', p: -1, x: 25, y: 25 }], L = readLand(JSON.parse(JSON.stringify(saveLand(plain(list))))).land; expect(L.placed[0]).toMatchObject(list[0]); expect(L.placed[1]).toMatchObject({ t: 'n.bamboo', x: 20, y: 20, s: 6 }); expect(L.placed[2]).toMatchObject({ t: 'sheep', x: 25, y: 25 }); });
  it('takes no nonsense from a file', () => { const o = saveLand(plain([at('arch', 30, 30)])), bad = JSON.parse(JSON.stringify(o)); bad.placed = [['n.arch', -1, 30, 30, '', 1e9, -4], ['n.arch', -1, 30, 30, '', 'x', 'y'], ['n.nothing', -1, 5, 5, '', 1, 1]]; const L = readLand(bad).land; for (const e of L.placed) { expect(Number.isInteger(e.a || 0)).toBe(true); expect((e.a || 0) >= 0 && (e.a || 0) < 16).toBe(true); expect((e.s || 10) >= 3 && (e.s || 10) <= 30).toBe(true); } });
  it('lets nobody build on rock or walk through it', () => {
    const wall = at('wall', 36, 36, 0, 17), S = match([wall]), shut = closes(wall, N); expect(shut.length).toBeGreaterThan(8); for (const k of shut) expect(S.solid[k]).toBe(1); S.players[0].seen?.fill?.(1); expect(canPlace(S, 0, 'cottage', 35, 35)).toBeFalsy();
    const u = addUnit(S, 0, 'settler', 36.5, 41.5); step(S, [{ k: 'go', p: 0, ids: [u.id], x: 36.5, y: 31.5 }]); let hit = 0; for (let i = 0; i < 1100; i++) { step(S, []); if (S.solid[(u.y | 0) * N + (u.x | 0)] === 1) hit++; } expect(hit).toBe(0); expect(Math.hypot(u.x - 36.5, u.y - 31.5)).toBeLessThan(1.6);
  });
  it('is the same on every device', () => { const list = [at('arch', 30.4, 31.2, 5, 17), at('falls', 40, 30, 3, 13), at('needle', 20, 30)], a = match(list), b = match(list); for (let i = 0; i < 60; i++) { step(a, []); step(b, []); } expect(fingerprint(a)).toBe(fingerprint(b)); expect([...a.solid]).toEqual([...b.solid]); });
});
