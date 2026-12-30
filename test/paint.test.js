// The paint of a land, and the looks of the interface: what can be checked without a screen.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { generate, MAPS, T, K } from '../src/sim/map.js';
import { createPaint, EARTH } from '../src/view/paint.js';
import { GROUND } from '../src/view/textures.js';

const land = (map, seed = 7) => { const L = generate(96, 2, seed, map); return { N: 96, seed, air: MAPS[map].air || '', terrain: L.terrain, nodeK: L.nodeK }; }, flat = (N = 40) => ({ N, seed: 3, air: 'desert', terrain: new Uint8Array(N * N), nodeK: new Uint8Array(N * N) });
describe('the paint of a land', () => {
  it('is the same on every device', () => { const S = land('dunes'), a = createPaint(S).tex.image.data, b = createPaint(S).tex.image.data; expect(a.length).toBe(192 * 192 * 4); expect(Buffer.compare(Buffer.from(a), Buffer.from(b))).toBe(0); });
  it('puts loose stones at the foot of rock', () => { const S = flat(); for (let y = 18; y < 23; y++) for (let x = 18; x < 23; x++) S.terrain[y * 40 + x] = T.ROCK; const p = createPaint(S); let near = 0, far = 0; for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; near += p.at(20.5 + Math.cos(a) * 2.9, 20.5 + Math.sin(a) * 2.9, 1); far += p.at(20.5 + Math.cos(a) * 13, 20.5 + Math.sin(a) * 13, 1); } expect(near / 24).toBeGreaterThan(0.6); expect(near).toBeGreaterThan(far * 1.5); });
  it('has light and dark places', () => { const d = createPaint(land('dunes')).tex.image.data; let lo = 255, hi = 0; for (let i = 2; i < d.length; i += 4) { lo = Math.min(lo, d[i]); hi = Math.max(hi, d[i]); } expect(hi - lo).toBeGreaterThan(120); });
  it('follows the brush, and only where it was', () => { const S = flat(), p = createPaint(S), old = p.tex.image.data.slice(); S.terrain[10 * 40 + 10] = T.ROCK; p.fill(0, 0, 21, 21); const all = createPaint(S).tex.image.data; let there = 0, away = 0; for (let y = 0; y < 80; y++) for (let x = 0; x < 80; x++) { const k = (y * 80 + x) * 4 + 1; if (p.tex.image.data[k] !== old[k]) (x < 42 && y < 42 ? there++ : away++); } expect(there).toBeGreaterThan(8); expect(away).toBe(0); expect(Buffer.compare(Buffer.from(p.tex.image.data), Buffer.from(all))).toBe(0); });
  it('knows every climate', () => { for (const a of ['', 'south', 'desert', 'steppe', 'jungle', 'marsh', 'north']) { expect(EARTH[a].dust).toHaveLength(3); expect(EARTH[a].stone).toHaveLength(3); } expect(K.TREE).toBeDefined(); });
});
describe('the looks of the interface', () => {
  const css = fs.readFileSync('src/ui/ages.css', 'utf8');
  it('has a colour set for every age, and pictures for all but the last, which is drawn', () => { for (let a = 1; a <= 8; a++) { expect(css).toContain(`.hud[data-age='${a}'] { --text:`); for (const k of ['panel', 'btn', 'on']) expect(fs.existsSync(`public/ui/ages/${k}${a}.webp`)).toBe(a < 8); } });
  it('keeps the pictures small', () => { const all = fs.readdirSync('public/ui/ages').reduce((s, f) => s + fs.statSync('public/ui/ages/' + f).size, 0); expect(all).toBeLessThan(260e3); });
  it('has one square of the ground picture for every layer', () => { const b = fs.readFileSync('public/tex/ground.webp'); const i = b.indexOf('VP8 '), w = b.readUInt16LE(i + 14) & 0x3fff, h = b.readUInt16LE(i + 16) & 0x3fff; expect(h / w).toBe(Object.keys(GROUND).length); });
});
