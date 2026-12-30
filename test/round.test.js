// The trees photographed from all round: do the pictures and their books belong together, and has every wood got its trees?
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { LIKE } from '../src/view/textures.js';
import { STANDS, LANDS, AIRS } from '../src/view/woods.js';
import { shapeOf } from '../src/view/round.js';

const size = (f) => { const b = fs.readFileSync(f), at = (s) => b.indexOf(s) === 12; if (at('VP8X')) return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1]; if (at('VP8L')) { const v = b.readUInt32LE(21); return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1]; } return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]; };
const SETS = { woods: 'round', jungle: 'round-jungle', desert: 'round-desert' }, book = (set) => JSON.parse(fs.readFileSync(`public/models/${SETS[set]}.json`, 'utf8')), album = (set) => Object.keys(JSON.parse(fs.readFileSync(`public/models/${set}.json`, 'utf8')).trees);
/** Every kind that grows in the woods of a set. */
const grows = (set) => { const zones = set === 'woods' ? [...Object.values(LANDS).flat(), ...Object.entries(AIRS).filter(([k]) => !k.endsWith('+')).flatMap(([, z]) => z), 'wet', 'palms'] : [...AIRS[set + '+'], ...(set === 'jungle' ? ['strand', 'river'] : ['dates'])]; return [...new Set(zones.flatMap((z) => Object.keys(STANDS[z])))]; };

describe.each(Object.keys(SETS))('round trees of the %s', (set) => {
  const B = book(set), names = Object.keys(B.trees), dir = `public/tex/${SETS[set]}`;
  it('has a round tree for everything that grows in its woods', () => { const all = album(set), kinds = grows(set); expect(kinds.length).toBeGreaterThan(5); for (const k of kinds) { const mine = all.filter((n) => n.replace(/\d+$/, '') === k); expect(mine.length, k).toBeGreaterThan(0); for (const n of mine) expect(shapeOf({ ...B, like: LIKE[set] }, n), n).toBeTruthy(); } });
  it('leaves bushes and reeds to the reliefs', () => { for (const n of ['bush1', 'reed1', 'berry1']) expect(shapeOf({ ...B, like: LIKE[set] }, n)).toBe(null); });
  it('has photographed every tree it speaks of, and speaks of every one', () => { expect([...new Set(Object.values(LIKE[set]).flat())].sort()).toEqual([...names].sort()); });
  it('has a place in the picture for every side and height', () => { expect(B.high).toHaveLength(4); for (const n of names) { const t = B.trees[n]; expect(t.rects).toHaveLength(B.sides * B.high.length); for (const r of t.rects) { expect(r.every(Number.isFinite)).toBe(true); expect(Math.min(r[2], r[3])).toBeGreaterThan(0); } for (const v of [t.tall, t.R, t.foot, t.mid, ...t.heart, ...t.blue]) expect(Number.isFinite(v)).toBe(true); expect(Math.abs(t.foot)).toBeLessThanOrEqual(1); } });
  it('has pictures of the right size, small ones too', () => { const w = B.sides * B.cell, h = B.high.length * B.cell; for (const n of names) for (const [d, k] of [['', 1], ['/s', 2]]) { expect(size(`${dir}${d}/${n}.webp`)).toEqual([w / k, h / k]); expect(size(`${dir}${d}/${n}-g.webp`)).toEqual([w / k, 2 * h / k]); expect(size(`${dir}${d}/${n}-n.webp`)).toEqual([w / 2 / k, 1.5 * h / k]); } });
  it('stays small enough to fetch', () => { const all = (d) => fs.readdirSync(d).filter((f) => f.endsWith('.webp')).reduce((s, f) => s + fs.statSync(`${d}/${f}`).size, 0); expect(all(dir)).toBeLessThan(13e6); expect(all(dir + '/s')).toBeLessThan(4e6); });
});
