// What a castle has to stand: swordsmen alone break on it once somebody shoots from inside, machines bring it down, and it grows with the ages.
import { describe, it, expect } from 'vitest';
import { createSim, step, addUnit, addBuilding, stat } from '../src/sim/sim.js';
import { TECHS } from '../src/sim/data.js';

function siege(age, army, guests = 0, seconds = 150) {
  const S = createSim({ seed: 5, size: 'small', map: 'openmarch', mode: 'conquest', age, winter: 'none', players: [{ name: 'A', realm: 0, team: 0 }, { name: 'B', realm: 0, team: 1 }] }), N = S.N, c = N >> 1;
  for (const P of S.players) { for (const [k, t] of Object.entries(TECHS)) if (k !== 'charter' && t.charter <= age && !t.line) P.techs[k] = true; P.stats = {}; P.cap = 400; }
  for (let k = 0; k < N * N; k++) { S.nodeK[k] = 0; if (!S.at[k]) S.solid[k] = 0; } for (let j = c - 24; j < c + 24; j++) for (let i = c - 24; i < c + 24; i++) S.terrain[j * N + i] = 0; S.ver++;
  const K = addBuilding(S, 0, 'keep', c - 2, c - 2, true), ids = []; for (let i = 0; i < guests; i++) { const u = addUnit(S, 0, 'fowler', c, c); u.in = K.id; K.guests.push(u.id); }
  army.forEach(([type, n], a) => { for (let i = 0; i < n; i++) ids.push(addUnit(S, 1, type, c + 15 + a * 0.8 + (i % 3) * 0.9, c - 5 + (i / 3 | 0)).id); }); const lives = () => ids.filter((i) => S.byId.get(i)?.hp > 0).length;
  for (let t = 0; t < 20 * seconds && K.hp > 0 && lives(); t++) step(S, t % 40 ? [] : [{ k: 'go', p: 1, ids: ids.filter((i) => S.byId.get(i)?.hp > 0 && (!t || S.byId.get(i).order.k === 'idle')), id: K.id }]); return { hp: Math.max(0, K.hp) / stat(S, 0, 'keep').hp, lives: lives() };
}
describe('the castle', () => {
  it('breaks twenty swordsmen when ten archers are inside', () => { const r = siege(3, [['hewer', 20]], 10); expect(r.lives).toBe(0); expect(r.hp).toBeGreaterThan(0.3); });
  it('costs them most of their men when it is empty', () => { const r = siege(3, [['hewer', 20]]); expect(r.lives).toBeLessThan(11); });
  it('falls to three trebuchets, but not at once', () => { expect(siege(4, [['stonecaster', 3]], 0, 40).hp).toBeGreaterThan(0.1); expect(siege(4, [['stonecaster', 3]], 0, 110).hp).toBe(0); });
  it('stands against infantry in later ages too, and falls to guns and tanks', () => { expect(siege(6, [['trooper', 25]], 0, 100).hp).toBeGreaterThan(0.7); expect(siege(6, [['fieldgun', 4], ['trooper', 10]], 0, 100).hp).toBe(0); });
  it('grows when its owner reaches a new age, and keeps its wounds', () => {
    const S = createSim({ seed: 5, size: 'small', map: 'openmarch', age: 4, players: [{ name: 'A', realm: 0, team: 0 }, { name: 'B', realm: 1, team: 1 }] }), s = S.ents.find((e) => e.type === 'hall' && e.p === 0), K = addBuilding(S, 0, 'keep', s.tx, s.ty + 8, true), was = stat(S, 0, 'keep').hp; K.hp = was / 2; S.players[0].charter = 5; step(S, []); const now = stat(S, 0, 'keep').hp; expect(now).toBeGreaterThan(was * 1.05); expect(K.hp / now).toBeCloseTo(0.5, 2);
  });
});
