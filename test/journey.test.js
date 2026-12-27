// The journey of the title: which street follows which, what a choice does, and that every street it names has its pictures.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { createJourney, STOPS, STREETS, LANDS, STAY, CHANGE, END, season, sideOf } from '../src/view/epochs.js';

const dice = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
/** Lets time pass until n more changes are over, and tells which streets came. */
function walk(J, n, dt = 0.1) { const came = []; for (let i = 0; i < 1e6 && came.length < n; i++) { const o = J.tick(dt); if (o.done) came.push(J.street); } return came; }

describe('the journey', () => {
  it('goes from the village to the colony, and starts again with the end of the world', () => {
    for (const seed of [3, 77, 4711]) {
      const J = createJourney({ rnd: dice(seed) }), seen = new Set(), ends = [];
      expect(J.street).toBe('medieval');
      for (let loop = 0; loop < 3; loop++) {
        const [land, steam, ind, mod, spc] = walk(J, 5), line = sideOf(spc); expect([LANDS.as[0], LANDS.me[0]]).toContain(land); expect(steam).toBe('steam'); expect([ind, mod, spc]).toEqual(['ind_' + line, 'mod_' + line, 'spc_' + line]); seen.add(line);
        while (!J.turn) J.tick(0.1); ends.push(J.turn.end); expect(walk(J, 1)).toEqual(['medieval']); expect(J.loop).toBe(loop + 1);
      }
      expect(ends).toEqual([true, true, true]); expect(seen.size).toBe(3); /* every government had its turn */
    }
  });

  it('waits until the next street is there', () => {
    let there = false; const J = createJourney({ rnd: dice(5), ready: () => there }); for (let i = 0; i < 600; i++) J.tick(0.1); expect(J.street).toBe('medieval'); expect(J.turn).toBe(null); expect(J.next.stop).toBe(1); there = true; J.tick(0.1); expect(J.turn.from).toBe('medieval');
  });

  it('follows whoever chooses a land or a government', () => {
    const J = createJourney({ rnd: dice(9) }); J.pick('me'); expect(walk(J, 1)).toEqual(['bazaar']); expect(J.stop).toBe(0); /* the same age elsewhere */ expect(walk(J, 1)).toEqual(['asia']);
    J.go(4); walk(J, 1); const was = J.line, other = ['fm', 'ws', 'co'].find((l) => l !== was); J.pick(other); while (!J.turn) J.tick(0.1); expect(J.turn.revolt).toBe(true); expect(walk(J, 1)).toEqual(['mod_' + other]); expect(walk(J, 1)).toEqual(['spc_' + other]);
    walk(J, 5); expect(J.street).not.toBe('ind_' + other); /* after the end of the world somebody else gets a try */
    J.pick('nonsense'); J.go(J.stop); expect(J.next === null || STREETS[J.next.street]).toBeTruthy();
  });

  it('keeps time running forward through a change, and jumps when it has to be calm', () => {
    for (const still of [false, true]) {
      const J = createJourney({ rnd: dice(21), still }); let hour = -1, year = -1, turns = 0, len = 0;
      for (let i = 0; i < 6000; i++) { const o = J.tick(0.05); if (o.turn && !still) { if (len) { expect(o.hour).toBeGreaterThanOrEqual(hour); expect(o.year).toBeGreaterThanOrEqual(year - 0.001) /* the same season may begin a week earlier */; } len += 0.05; } if (o.done) { turns++; expect(Math.abs((o.hour % 24) - STREETS[J.street].hours[0])).toBeLessThan(1e-6); if (!still) expect(len).toBeGreaterThan((o.done.end ? END : CHANGE) - 0.2); len = 0; } hour = o.hour; year = o.year; }
      expect(turns).toBeGreaterThan(8);
    }
    expect(STAY).toBeGreaterThan(CHANGE);
  });

  it('knows the seasons', () => {
    expect(season(0).snow).toBe(1); expect(season(1).snow).toBe(1); expect(season(0.5)).toMatchObject({ snow: 0, gold: 0, bloom: 0 }); expect(season(0.27).bloom).toBe(1); expect(season(0.8).gold).toBe(1);
    let last = season(0); for (let y = 0; y <= 2; y += 0.002) { const s = season(y); for (const k in s) { expect(s[k]).toBeGreaterThanOrEqual(0); expect(s[k]).toBeLessThanOrEqual(1); expect(Math.abs(s[k] - last[k])).toBeLessThan(0.08); } last = s; }
  });

  it('has the pictures of every street, for lying and for standing screens', () => {
    const plan = JSON.parse(fs.readFileSync('public/street/street.json', 'utf8')), names = new Set([...Object.keys(STREETS), 'medieval-snow']), figures = JSON.parse(fs.readFileSync('public/models/folk.json', 'utf8')).figures;
    expect(new Set(Object.keys(plan.epochs))).toEqual(names); expect(STOPS.length).toBe(6);
    for (const n of names) for (const v of ['wide', 'tall']) { expect(plan.epochs[n].views[v], n + v).toBeTruthy(); for (const f of [`${n}-${v}.bin`, ...['back', 'front'].flatMap((l) => ['sun', 'sky', 'lamp', 'data', 'snow'].map((k) => `${n}-${v}-${l}-${k}.webp`))]) expect(fs.existsSync('public/street/' + f), f).toBe(true); }
    for (const [n, s] of Object.entries(STREETS)) for (const k of [...s.who.map((w) => w[0]), s.guard, ...(s.drive || []), ...(s.fly || []).filter((f) => f !== 'ship')]) expect(figures[k] || k.startsWith('settler') || figures[k + '.f'], `${n}: ${k}`).toBeTruthy();
  });
});
