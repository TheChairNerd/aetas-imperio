import { describe, it, expect } from 'vitest';
import { createSim, step, foes, truceLeft, fingerprint } from '../src/sim/sim.js';
import { addBuilding } from '../src/sim/sim.js';
import { createRoom } from '../server/referee.js';
import { pack, unpack } from '../src/net/snap.js';
import { TPS } from '../src/sim/data.js';

const two = [{ name: 'A', realm: 'aldermark' }, { name: 'B', realm: 'korrund', ai: 'hard' }], run = (S, secs, news = []) => { for (let i = 0; i < secs * TPS; i++) { step(S, []); for (const e of S.events) if (['truce', 'peace', 'over'].includes(e.k)) news.push({ ...e, tick: S.tick - 1 }); } return news; };
describe('a truce that the table has set', () => {
  it('nobody can attack until it is over, and everybody is told', () => { const S = createSim({ seed: 5, players: two, truce: 120 }); expect(foes(S, 0, 1)).toBe(false); expect(truceLeft(S)).toBe(120); const news = run(S, 119); expect(foes(S, 0, 1)).toBe(false); expect(news.map((e) => [e.k, e.secs])).toEqual([['peace', 120], ['peace', 60]]); run(S, 2, news); expect(news.at(-1)).toMatchObject({ k: 'truce', tick: 120 * TPS }); expect(foes(S, 0, 1)).toBe(true); expect(truceLeft(S)).toBe(0); });
  it('lasts longer than the first year, also where the game brings a shorter one', () => { for (const mode of ['conquest', 'firstthaw']) { const S = createSim({ seed: 5, players: two.map((p) => ({ ...p, ai: null })), mode, truce: 600 }); run(S, 400); expect(S.truce).toBe(true); expect(truceLeft(S)).toBeCloseTo(200, 0); run(S, 201); expect(S.truce).toBe(false); } });
  it('without one everything is as it was', () => { const S = createSim({ seed: 5, players: two }); expect(S.truce).toBe(false); expect(S.peace).toBe(0); const T = createSim({ seed: 5, players: two, mode: 'firstthaw' }); expect(truceLeft(T)).toBe(360); });
  it('a Wonder wins nothing while nobody may touch it', () => { const S = createSim({ seed: 5, players: two.map((p) => ({ ...p, ai: null })), truce: 500 }), h = S.ents.find((e) => e.type === 'hall' && e.p === 0); const w = addBuilding(S, 0, 'beacon', h.tx + 7, h.ty, true); w.lit = 0; run(S, 480); expect(S.over).toBe(null); run(S, 340); expect(S.over).toBe(null); run(S, 60); expect(S.over).toMatchObject({ team: 0, how: 'beacon' }); });
  it('goes along in the picture of a match', () => { const setup = { seed: 5, players: two, truce: 300 }, S = createSim(setup); run(S, 60); step(S, [{ k: 'look' }]); step(S, []); const T = unpack(pack(S), setup); S.paths.forget(); run(S, 260); run(T, 260); expect(T.truce).toBe(false); expect(fingerprint(T)).toBe(fingerprint(S)); });
});
describe('at the table', () => {
  it('the host sets the truce and the first age, everybody sees them, and the match has them', () => {
    const heard = [[], []], room = createRoom({ realms: ['aldermark', 'korrund'], now: () => 0 }), [a, b] = heard.map((l, i) => room.join({ key: 'k' + i, name: 'N' + i, realm: 'aldermark', send: (m) => l.push(structuredClone(m)) }));
    room.hear(b, { t: 'set', set: { truce: 900 } }); expect(heard[1].filter((m) => m.t === 'room').at(-1).truce).toBe(0); room.hear(a, { t: 'set', set: { truce: 900, age: 5 } }); expect(heard[1].filter((m) => m.t === 'room').at(-1)).toMatchObject({ truce: 900, age: 5, last: 8 }); room.hear(a, { t: 'set', set: { truce: 'x' } }); room.hear(a, { t: 'set', set: { truce: 99999 } }); room.hear(a, { t: 'start' });
    const go = heard[1].find((m) => m.t === 'go'); expect(go.setup).toMatchObject({ truce: 900, age: 5 }); const S = createSim(go.setup); expect(S.truce).toBe(true); expect(S.players.every((p) => p.charter === 5)).toBe(true); room.close();
  });
});
