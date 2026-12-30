import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { T } from '../src/sim/map.js';
import { relief } from '../src/view/land.js';
import { WATER } from '../src/view/water.js';

// The editor shows a land with the same pictures as a match, but there is no match: it makes a small stand-in for one. Whatever the pictures reach
// into without asking first has to be there. A dock looked for its water in the ways across the land, and the editor had none: the page broke down.
describe('the map editor', () => {
  const editor = fs.readFileSync('src/ui/editor.js', 'utf8'), from = editor.indexOf('S = { N: L.N'), until = editor.indexOf('things.set(L.placed', from), made = editor.slice(from, until);
  const has = (k) => new RegExp(`[{,]\\s*${k}\\s*[:,}]`).test(made) || made.includes(`S.${k} =`) || made.includes(`S.${k} ||=`);
  it('is still built the way this test reads it', () => { expect(from).toBeGreaterThan(0); expect(until).toBeGreaterThan(from); });
  it.each(['view.js', 'town.js', 'scenery.js', 'land.js'])('has all that %s takes for granted', (f) => {
    const s = fs.readFileSync('src/view/' + f, 'utf8'), needs = [...new Set([...s.matchAll(/(?<![\w.])S\.([a-zA-Z]+)[.[]/g)].map((m) => m[1]))].filter((k) => !new RegExp(`S\\.${k} (&&|\\?)|S\\.${k}\\?\\.`).test(s)); expect(needs.length).toBeGreaterThan(1); expect(needs.filter((k) => !has(k))).toEqual([]);
  });
  it('knows the ways across the land', () => expect(made).toContain('S.paths = createPaths(S)'));
});

// Whatever is built, the shore stays where it is. Fields, workshops and castles at the water used to pull the bed of the sea up under their corners.
describe('the shore', () => {
  const N = 24, W = N + 1, land = () => { const S = { N, seed: 3, terrain: new Uint8Array(N * N), nodeK: new Uint8Array(N * N), height: new Float32Array(W * W).fill(0.5) }; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (x > 13) S.terrain[y * N + x] = T.RIVER; return S; };
  const all = (f) => { const o = []; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) o.push(f(x, y)); return o; };
  it.each([1, 2, 3, 4])('stays where it is beside a building of %i tiles, which gets a floor over the water', (w) => {
    const H = relief(land()), was = all(H.at), h = H.level(14 - w, 9, w); all(H.at).forEach((v, k) => { if (was[k] < WATER) expect(v).toBeLessThan(WATER); }); expect(H.lies(14 - w, 9, w).low).toBeLessThan(WATER); expect(H.on(13.9, 9.5)).toBeCloseTo(h); expect(H.on(14.5, 9.5)).toBeLessThan(WATER); H.leave(14 - w, 9); expect(H.on(13.9, 9.5)).toBeLessThan(h);
  });
  it('is only cut away under a dock', () => { const H = relief(land()), was = all(H.at); H.level(12, 9, 3, 0.045); all(H.at).forEach((v, k) => expect(v).toBeLessThanOrEqual(was[k] + 1e-6)); expect(H.on(13, 10)).toBeCloseTo(H.at(13, 10)); });
  it('does not become a floor where there is no building', () => { const H = relief(land()); expect(H.on(20, 5)).toBeLessThan(WATER); });
});
