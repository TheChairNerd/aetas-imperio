// What spectators are told: battles once and with the right sides, raids, lost towns, missiles, who resigned; and never the same thing over and over.
import { describe, it, expect } from 'vitest';
import { createSim, step, addUnit, addBuilding } from '../src/sim/sim.js';
import { createTidings } from '../src/ui/tidings.js';

const plain = (n = 2, more = {}) => createSim({ seed: 5, map: 'openmarch', age: 4, cheats: true, players: Array.from({ length: n }, (_, i) => ({ name: ['Ada', 'Bo', 'Cy', 'Dee'][i], realm: 'aldermark', team: more.teams?.[i] ?? i })), ...more });
/** Lets the match run and collects the news. */
const watch = (S) => { const hear = createTidings(S), all = []; return { all, texts: () => all.map((m) => m.text), run(n, orders = []) { for (let i = 0; i < n; i++) { step(S, i ? [] : orders); all.push(...hear(S.events)); } } }; };
const army = (S, p, x, y, n, type = 'hewer') => Array.from({ length: n }, (_, i) => addUnit(S, p, type, x + (i % 5) * 0.8, y + (i / 5 | 0) * 0.8).id), charge = (p, ids, x, y) => ({ k: 'go', p, ids, x, y, amove: true });

describe('the news for spectators', () => {
  it('a battle is told once, with both sides, its place and how it ended', () => {
    const S = plain(4, { teams: [0, 1, 0, 1] }), w = watch(S), m = S.N / 2, a = army(S, 0, m - 6, m, 12), c = army(S, 2, m - 6, m - 5, 6), b = army(S, 1, m + 3, m, 12); w.run(2200, [charge(0, a, m + 4, m), charge(2, c, m + 4, m), charge(1, b, m - 5, m)]);
    const l = w.all.filter((q) => q.text.startsWith('Battle')); expect(w.texts().filter((t) => /Battle/.test(t))).toHaveLength(1); expect(l[0].text).toBe('Battle: Ada + Cy against Bo'); expect(l[0]).toMatchObject({ big: true, act: true, ui: 'alarm' }); expect(Math.hypot(l[0].at.x - m, l[0].at.y - m)).toBeLessThan(10);
    const end = w.texts().find((t) => t.startsWith('The battle is over')); expect(end).toMatch(/Fallen: .*Bo 1?\d/); expect(w.all.filter((q) => / attacks /.test(q.text)).length).toBeLessThan(4);
  });
  it('a raid on villagers, and a town that falls', () => {
    const S = plain(), w = watch(S), s = S.starts[1], a = army(S, 0, s.x + 3, s.y + 6, 15, 'ironrider'), sheep = S.ents.filter((e) => e.p === 1 && e.cls === 'folk').map((e) => e.id); for (let i = 0; i < 6; i++) addUnit(S, 1, 'settler', s.x + 3 + i * 0.4, s.y + 5); w.run(500, [charge(0, a, s.x + 2, s.y + 5)]); expect(sheep.length).toBeGreaterThan(2);
    expect(w.texts()).toContain('Bo is losing villagers'); expect(w.texts().some((t) => t === 'Ada attacks Bo' || t === 'Bo is under attack')).toBe(true);
    const T = plain(), v = watch(T), k = addBuilding(T, 1, 'keep', T.N / 2, T.N / 2, true); v.run(3); v.run(5, [{ k: 'raze', p: 1, id: k.id }]); expect(v.all.find((q) => q.text === 'Bo has lost a Castle')).toMatchObject({ big: true, p: 1, bad: true }); v.run(5); expect(v.texts().filter((t) => /Castle/.test(t))).toHaveLength(1);
  });
  it('whoever resigns is named, and nothing is said about every building that falls with them', () => {
    const S = plain(3), w = watch(S); addBuilding(S, 1, 'keep', S.N / 2, S.N / 2, true); army(S, 1, 40, 40, 9); w.run(5); w.run(60, [{ k: 'resign', p: 1 }]); expect(w.texts()).toEqual(['Bo has resigned']); expect(w.all[0]).toMatchObject({ big: true, p: 1 });
  });
  it('a missile: ready, on its way to somebody, and what it did', () => {
    const S = plain(2, { age: 8 }), w = watch(S), s = S.starts[1], base = addBuilding(S, 0, 'missiles', Math.round(s.x + (S.starts[0].x - s.x) * 0.4), Math.round(s.y + (S.starts[0].y - s.y) * 0.4), true); w.run(2); w.run(2, [{ k: 'cheat', p: 0, what: 'nuke' }]); expect(base.armed).toBeTruthy(); w.run(1500, [{ k: 'launch', p: 0, ids: [base.id], x: s.x, y: s.y }]);
    expect(w.texts()).toContain('Ada has launched a missile at Bo!'); expect(w.texts().some((t) => /^The missile has struck/.test(t))).toBe(true); expect(w.texts().filter((t) => /has lost/.test(t))).toEqual([]);
  });
  it('stays quiet in a long match between computers: a few lines each minute at most', () => {
    const S = createSim({ seed: 9, map: 'twinbanks', mode: 'fullstores', age: 3, players: [0, 1, 0, 1].map((team, i) => ({ name: 'P' + i, realm: ['aldermark', 'korrund', 'oyuun', 'hallin'][i], team, ai: 'hard' })) }), w = watch(S), at = []; for (let i = 0; i < 8400 && !S.over; i += 1200) { const n = w.all.length; w.run(1200); at.push(w.all.length - n); } expect(w.all.length).toBeGreaterThan(8); expect(Math.max(...at)).toBeLessThan(16); if (process.env.SHOW) console.log(at.join(' '), '\n' + w.texts().join('\n'));
  }, 60000);
});
