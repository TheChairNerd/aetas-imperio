// Whoever runs the place steps into a match, and bombs come out of the clear sky.
import { describe, it, expect } from 'vitest';
import { createSim, step, apply, addUnit, addBuilding, fingerprint, stat } from '../src/sim/sim.js'; import { createRoom } from '../server/referee.js';
const make = (more = {}) => { const S = createSim({ seed: 5, map: 'openmarch', size: 'small', age: 7, players: [0, 1].map((i) => ({ name: 'P' + i, realm: 'aldermark', team: i })), ...more }); for (const P of S.players) { P.chose = true; P.line = 'co'; } step(S, []); return S; }, run = (S, n) => { const seen = []; for (let i = 0; i < n; i++) { step(S, []); seen.push(...S.events); } return seen; };

describe('bombs out of the clear sky', () => {
  it('come down exactly there, on friend and foe, five seconds after the siren', () => {
    const S = make({ cheats: true }), a = addUnit(S, 0, 'trooper', 40, 40), b = addUnit(S, 1, 'trooper', 41, 40), far = addUnit(S, 1, 'trooper', 60, 40); expect(apply(S, { k: 'cheat', p: 0, what: 'strike', type: 'nuke', x: 40, y: 40 })).toBe(true); expect(S.nukes).toHaveLength(1); expect(S.defcon).toBeGreaterThan(0); run(S, 90); expect(a.hp).toBeGreaterThan(0); const ev = run(S, 20); expect(ev.some((e) => e.k === 'nuke' && e.x === 40 && e.y === 40)).toBe(true); expect([a.hp <= 0, b.hp <= 0, far.hp > 0]).toEqual([true, true, true]);
  });
  it('a thermobaric one falls at once, hurts what stands there and spares nobody', () => {
    const S = make({ cheats: true }), a = addUnit(S, 0, 'trooper', 40, 40), b = addUnit(S, 1, 'trooper', 40.6, 40), h = addBuilding(S, 1, 'cottage', 42, 39, true), was = h.hp; apply(S, { k: 'cheat', p: 0, what: 'strike', type: 'thermo', x: 40, y: 40 }); const ev = run(S, 20); expect(ev.some((e) => e.k === 'land' && e.kind === 'thermo')).toBe(true); expect([a.hp <= 0, b.hp <= 0, h.hp < was]).toEqual([true, true, true]);
  });
  it('need the codes to be allowed, and a place on the land', () => { const S = make(); expect(apply(S, { k: 'cheat', p: 0, what: 'strike', type: 'nuke', x: 40, y: 40 })).toBe(false); const T = make({ cheats: true }); for (const c of [{ type: 'nuke', x: -4, y: 9 }, { type: 'nuke', x: 'a', y: 9 }, { type: 'sun', x: 9, y: 9 }]) expect(apply(T, { k: 'cheat', p: 0, what: 'strike', ...c })).toBe(false); });
});
describe('the arbiter of a match', () => {
  it('helps one player, strikes, and takes somebody out, the same on every device', () => {
    const A = make(), B = make(), all = (c) => [A, B].map((S) => apply(S, { k: 'god', ...c })), gold = A.players[1].res[3], n = A.ents.length; expect(all({ p: 1, what: 'goods', res: -1, n: 500 })).toEqual([true, true]); expect(A.players[1].res[3]).toBe(gold + 500); expect(A.events.filter((e) => e.k === 'god')).toHaveLength(1); expect(A.events.some((e) => e.k === 'cheat')).toBe(false);
    const h = A.ents.find((e) => e.p === 1 && e.type === 'hall'); all({ p: 1, what: 'units', type: 'trooper', n: 5, x: h.x, y: h.y }); expect(A.ents.length).toBe(n + 5); expect(A.ents.slice(-5).every((e) => e.p === 1)).toBe(true); h.hp = 10; B.byId.get(h.id).hp = 10; all({ p: 1, what: 'heal' }); expect(h.hp).toBe(stat(A, 1, 'hall').hp);
    all({ p: -1, what: 'strike', type: 'nuke', x: 30, y: 30 }); all({ p: -1, what: 'strike', type: 'thermo', x: 34, y: 30, hush: true }); expect(A.events.at(-1)).toMatchObject({ k: 'god', hush: true }); run(A, 200); run(B, 200); expect(fingerprint(A)).toBe(fingerprint(B)); all({ p: 0, what: 'out' }); expect(A.players[0].alive).toBe(false); run(A, 40); expect(A.over).toBeTruthy();
  });
  it('is only who the meeting place says, and no player can give such orders', () => {
    let t = 1000; const room = createRoom({ realms: ['aldermark'], now: () => t, guarded: true, code: 'BCDFG' }), of = {}, come = (key, more) => { of[key] = []; return room.join({ key: 'key-of-' + key, name: key, send: (m) => of[key].push(m), ...more }); }, a = come('ann', { code: 'BCDFG' }); come('bo', { code: 'BCDFG' }); const w = come('wim', { watch: true }), g = come('gil', { watch: true }); room.hear(a, { t: 'start' }); t += 2600; const beat = () => { for (let i = 0; i < 3; i++) { t += 100; room.beat(); } }, orders = () => room.room.match.log.flatMap(([, l]) => l).filter((o) => o.k === 'god');
    room.hear(a, { t: 'cmd', c: { k: 'god', what: 'win', p: 0 } }); room.hear(w, { t: 'god', c: { what: 'win', p: 0 } }); room.hear(g, { t: 'god', c: { what: 'goods', p: 1, res: 0, n: 100 } }); beat(); expect(orders()).toEqual([]); room.crown(g); expect(of.gil.at(-1)).toMatchObject({ god: true, watching: true }); expect(of.wim.at(-1).god).toBe(false);
    room.hear(g, { t: 'god', c: { what: 'goods', p: 1, res: 0, n: 100, k: 'cheat', junk: 1 } }); room.hear(g, { t: 'god', c: { what: 'strike', type: 'nuke', x: 9, y: 9, hush: true } }); room.hear(g, { t: 'god', c: { what: 'cook' } }); beat(); expect(orders()).toEqual([{ k: 'god', p: 1, what: 'goods', n: 100, res: 0 }, { k: 'god', p: -1, what: 'strike', x: 9, y: 9, type: 'nuke', hush: true }]);
    const n = room.room.match.turn; room.hear(g, { t: 'still', on: true }); beat(); expect(room.room.match.turn).toBe(n); expect(of.ann.at(-1)).toMatchObject({ t: 'still', by: 'gil' }); room.hear(g, { t: 'still', on: false }); beat(); expect(room.room.match.turn).toBeGreaterThan(n); room.close();
  });
});
