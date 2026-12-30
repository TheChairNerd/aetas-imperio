// How the computer players differ: the levels, one of them for beginners, and what kind of player each of them is.
import { describe, it, expect } from 'vitest'; import fs from 'node:fs';
import { createSim, step, soldier, gap, fingerprint } from '../src/sim/sim.js'; import { LEVELS, TEMPERS, CHANCE, temperOf, suit } from '../src/sim/temper.js'; import { pack, unpack } from '../src/net/snap.js'; import { createRoom } from '../server/referee.js';

const table = (seed, a, b, more = {}) => ({ seed, map: 'openmarch', ...more, players: [{ realm: 'meshet', name: 'A', ...a }, { realm: 'oyuun', name: 'B', ...b }] }), men = (S, p) => S.ents.filter((e) => e.p === p && e.unit && soldier(e)), hall = (S, p) => S.ents.find((e) => e.p === p && e.type === 'hall');
/** The minute at which soldiers of B first stand near the first building of A, who does nothing at all. */
function firstVisit(seed, b, minutes) { const S = createSim(table(seed, { ai: null }, b)), home = hall(S, 0); let most = 0; while (S.tick < minutes * 1200 && !S.over) { step(S); if (S.tick % 40) continue; const l = men(S, 1); most = Math.max(most, l.length); if (l.some((e) => e.type !== 'outrider' && gap(e, home) < 14)) return { at: S.tick / 1200, most, S }; } return { at: Infinity, most, S }; }

describe('levels and kinds of computer players', () => {
  it('are known to the referee by the same names', () => { const text = fs.readFileSync('server/referee.js', 'utf8'), list = (name) => JSON.parse(text.match(new RegExp(`${name} = (\\[[^\\]]*\\])`))[1].replaceAll("'", '"')); expect(list(' AI')).toEqual(Object.keys(LEVELS)); expect(list('TEMPER')).toEqual(['chance', ...Object.keys(TEMPERS)]); });
  it('have a name and a note each', () => { for (const w of [...Object.values(LEVELS), ...Object.values(TEMPERS), CHANCE]) { expect(w.name).toMatch(/^[A-Z]/); expect(w.note).toMatch(/\.$/); } });
  it('by chance means the same one on every device, and not the same one in every seat', () => { const all = new Set(); for (let seed = 1; seed < 40; seed++) { const l = [0, 1, 2, 3, 4, 5].map((i) => temperOf('chance', seed, i)); expect([0, 1, 2, 3, 4, 5].map((i) => temperOf('chance', seed, i))).toEqual(l); expect(new Set(l).size).toBeGreaterThan(1); for (const t of l) all.add(t); } expect([...all].sort()).toEqual(Object.keys(TEMPERS).sort()); });
  it('fall back to something sensible when somebody sends nonsense', () => { expect(temperOf('constructor', 1, 1)).toBe('commander'); expect(temperOf(undefined, 1, 1)).toBe('commander'); expect(suit('nobody', 'nothing')).toEqual(suit('normal', 'commander')); });

  it('travel from the table into the match', () => {
    const got = [], room = createRoom({ realms: ['meshet', 'oyuun'], now: () => 1000 }), me = room.join({ key: 'k', name: 'Ann', send: (m) => got.push(m) }), last = (t) => got.filter((m) => m.t === t).at(-1); room.hear(me, { t: 'add' }); let s = last('room').seats[1]; expect([s.ai, s.temper]).toEqual(['normal', 'chance']);
    room.hear(me, { t: 'seat', pid: s.pid, set: { ai: 'novice', temper: 'raider' } }); s = last('room').seats[1]; expect([s.ai, s.temper]).toEqual(['novice', 'raider']); room.hear(me, { t: 'seat', pid: s.pid, set: { ai: 'god', temper: 'toString' } }); s = last('room').seats[1]; expect([s.ai, s.temper]).toEqual(['novice', 'raider']);
    expect(last('room').seats[0].temper).toBeUndefined(); room.hear(me, { t: 'start' }); const m = got.find((q) => q.setup); expect(m.setup.players[1]).toMatchObject({ ai: 'novice', temper: 'raider' }); expect(m.setup.players[0].temper).toBeUndefined(); room.close?.();
  });
  it('play the same match on every device, and go on from a picture of it', () => {
    const setup = table(7, { ai: 'master', temper: 'chance' }, { ai: 'hard', temper: 'avenger' }), a = createSim(setup), b = createSim(setup); for (let i = 0; i < 7200; i++) { step(a); step(b); } expect(fingerprint(a)).toBe(fingerprint(b));
    const c = unpack(pack(a), setup); expect(c.players.map((p) => p.temper)).toEqual(a.players.map((p) => p.temper)); step(a, [{ k: 'look' }]); step(c, [{ k: 'look' }]); for (let i = 0; i < 2400; i++) { step(a); step(c); } expect(fingerprint(a)).toBe(fingerprint(c));
  }, 60000);
  it('without a word about it they play as they always have', () => { const a = createSim(table(5, { ai: 'normal' }, { ai: 'easy' })), b = createSim(table(5, { ai: 'normal', temper: 'commander' }, { ai: 'easy', temper: 'commander' })); for (let i = 0; i < 4800; i++) { step(a); step(b); } expect(fingerprint(a)).toBe(fingerprint(b)); }, 60000);

  it('the one for beginners comes late, with few, and leaves somebody who does nothing time to learn', () => { for (const seed of [4, 19]) { const v = firstVisit(seed, { ai: 'novice', temper: 'commander' }, 13); expect(v.at).toBeGreaterThan(11); expect(v.most).toBeLessThanOrEqual(8); expect(v.S.players[1].charter).toBeLessThanOrEqual(2); } }, 60000);
  it('no temper makes the beginner a danger early on', () => { for (const temper of ['raider', 'scholar']) { const v = firstVisit(4, { ai: 'novice', temper }, 8); expect(v.at).toBe(Infinity); expect(v.most).toBeLessThanOrEqual(8); } }, 60000);
  it('a raider is at the door long before a builder', () => { const r = firstVisit(4, { ai: 'normal', temper: 'raider' }, 14), b = firstVisit(4, { ai: 'normal', temper: 'builder' }, Math.min(14, r.at + 2)); expect(r.at).toBeLessThan(10); expect(b.at).toBe(Infinity); }, 60000);
});
