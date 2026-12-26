import { describe, it, expect } from 'vitest';
import { createSim, step, fingerprint, stat, apply, canPlace, costOf, addUnit, addBuilding, why, nameOf } from '../src/sim/sim.js';
import { PROOF, UNITS, BUILDINGS, TECHS, REALMS, VS, SEASON, TPS } from '../src/sim/data.js';
import { T, K, MAPS, saveLand, readLand } from '../src/sim/map.js';
import { MODES, toCode, fromCode } from '../src/sim/modes.js';

const two = (o = {}) => createSim({ seed: 7, players: [{ realm: 'aldermark' }, { realm: 'korrund' }], ...o });
const run = (S, n) => { for (let i = 0; i < n; i++) step(S); return S; };
const folk = (S, p = 0) => S.ents.filter((e) => e.p === p && e.cls === 'folk');

describe('data', () => {
  it('has twelve realms, each with two strengths and a troop of its own', () => {
    expect(Object.keys(REALMS)).toHaveLength(12);
    for (const [id, r] of Object.entries(REALMS)) { expect(r.perks).toHaveLength(2); expect(r.mods.length).toBeGreaterThan(1); expect(UNITS['own_' + id].name).toBe(r.own.name); }
  });
  it('only names things that exist', () => {
    for (const b of Object.values(BUILDINGS)) { for (const t of b.trains || []) expect(t === 'own' || UNITS[t]).toBeTruthy(); for (const t of b.techs || []) expect(TECHS[t]).toBeTruthy(); }
    for (const u of Object.values(UNITS)) expect(u.cls === 'engine' || VS[u.cls]).toBeTruthy();
  });
});
describe('land', () => {
  it.each(Object.keys(MAPS))('%s gives every player goods nearby and a way to every other player', (map) => {
    for (const n of [2, 3, 4, 6, 8]) for (const seed of [1, 2, 3]) {
      const S = createSim({ seed, map, players: Array.from({ length: n }, () => ({ realm: 'hallin' }))}); if (S.built?.length) S.solid.fill(0); const D = S.paths.field(0, S.starts[0].x, S.starts[0].y + 3, 1, 1);
      for (const s of S.starts) { expect(D[(s.y + 3) * S.N + s.x], `${n} players, seed ${seed}`).toBeLessThan(1e9); const near = [0, 0, 0, 0, 0, 0, 0]; for (let y = s.y - 14; y <= s.y + 14; y++) for (let x = s.x - 14; x <= s.x + 14; x++) if (x >= 0 && y >= 0 && x < S.N && y < S.N) near[S.nodeK[y * S.N + x]]++; expect(Math.min(...near.slice(1, 5))).toBeGreaterThan(2); }
    }
  });
});
describe('villagers', () => {
  it('bring in timber', () => { const S = two(), t0 = S.players[0].res[1]; const u = folk(S)[0]; let i = -1; for (let k = 0, bd = 1e9; k < S.N * S.N; k++) if (S.nodeK[k] === K.TREE) { const d = Math.hypot(k % S.N - u.x, (k / S.N | 0) - u.y); if (d < bd) { bd = d; i = k; } } step(S, [{ p: 0, k: 'go', ids: folk(S).map((e) => e.id), x: i % S.N + 0.5, y: (i / S.N | 0) + 0.5 }]); run(S, 1400); expect(S.players[0].res[1]).toBeGreaterThan(t0 + 40); });
  it('raise a house and get room for more people', () => { const S = two(), s = S.starts[0]; let at = null; for (let r = 4; r < 9 && !at; r++) if (canPlace(S, 0, 'cottage', s.x + r, s.y)) at = [s.x + r, s.y]; expect(apply(S, { p: 0, k: 'build', ids: folk(S).map((e) => e.id), type: 'cottage', x: at[0], y: at[1] })).toBe(true); const cap = S.players[0].cap; run(S, 700); expect(S.players[0].cap).toBe(cap + 7); });
  it('work a farm, and get far less from it only in a harsh winter', () => {
    const yields = [[1, 'harsh'], [3, 'harsh'], [3, 'mild']].map(([season, winter]) => { const S = two({ winter }), s = S.starts[0]; S.players[0].res = [0, 500, 0, 0]; expect(why(S, 0, 'field')).toEqual({ after: 'granary' }); addBuilding(S, 0, 'granary', s.x - 8, s.y - 3, true); step(S); let at = null; for (let y = -8; y < 8 && !at; y++) for (let x = 3; x < 9 && !at; x++) if (canPlace(S, 0, 'field', s.x + x, s.y + y)) at = [s.x + x, s.y + y]; apply(S, { p: 0, k: 'build', ids: [folk(S)[0].id], type: 'field', x: at[0], y: at[1] }); run(S, 500); S.tick = SEASON * season; run(S, 5); S.players[0].res[0] = 0; run(S, 1500); return S.players[0].res[0]; });
    expect(yields[0]).toBeGreaterThan(yields[1] * 1.8); expect(yields[0]).toBeGreaterThan(20); expect(yields[2]).toBeGreaterThan(yields[1] * 1.6);
  });
});
describe('the year', () => {
  it('freezes the river in a harsh winter only, and opens it again', () => {
    const mild = two(); mild.tick = SEASON * 3 - 1; run(mild, 3); expect(mild.season).toBe(3); expect(mild.frozen).toBe(false); const S = two({ winter: 'harsh' }); let i = S.terrain.indexOf(T.RIVER); const x = i % S.N, y = (i - x) / S.N; expect(S.paths.open(x, y, 0)).toBe(false); S.tick = SEASON * 3 - 1; run(S, 3); expect(S.frozen).toBe(true); expect(S.paths.open(x, y, 0) || S.nodeK[i] > 0).toBe(true);
    S.tick = SEASON * 4 - 1; run(S, 3); expect(S.frozen).toBe(false); expect(S.season).toBe(0); expect(S.year).toBe(2);
  });
  it('is hard on troops far from a fire, except for Hallin', () => {
    const lost = (realm) => { const S = createSim({ seed: 7, winter: 'harsh', players: [{ realm }, { realm: 'korrund' }] }), u = S.ents.find((e) => e.type === 'outrider' && e.p === 0); for (let k = 0; k < S.N * S.N; k++) { const x = k % S.N, y = k / S.N | 0; if (S.paths.open(x, y, 0) && S.terrain[k] < 2 && S.starts.every((s) => Math.hypot(s.x - x, s.y - y) > 20)) { u.x = x + 0.5; u.y = y + 0.5; break; } } S.tick = SEASON * 3; const hp = u.hp; run(S, 600); return hp - u.hp; };
    expect(lost('aldermark')).toBeGreaterThan(5); expect(lost('hallin')).toBe(0);
  });
});
describe('fighting', () => {
  // Equal cost on both sides, on open ground: the troop named first should win.
  const duel = (a, b, seed) => { const S = createSim({ seed, players: [{ realm: 'meshet' }, { realm: 'meshet' }] }), worth = (t) => UNITS[t].cost.reduce((q, v, i) => q + v * [1, 1, 1.2, 1.5][i], 0), n = [12, Math.max(1, Math.round(12 * worth(a) / worth(b)))]; S.nodeK.fill(0); S.terrain.fill(0); S.ver++; S.players[0].charter = S.players[1].charter = 4; const put = [[], []];
    [a, b].forEach((type, p) => { const h = S.ents.find((e) => e.type === 'hall' && e.p === p); S.players[p].cap = 120; for (let i = 0; i < n[p]; i++) { h.queue.push({ type, left: 0, cost: [0, 0, 0, 0] }); } }); S.ents.filter((e) => e.type === 'hall').forEach((h) => { h.pop = 0; }); for (let i = 0; i < 14; i++) { S.players.forEach((p) => { p.cap = 120; }); step(S); }
    S.players.forEach((p) => { p.cap = 120; }); for (let i = 0; i < 40; i++) { S.players.forEach((p) => { p.cap = 120; }); step(S); }
    S.ents.forEach((e) => { if (e.unit && e.type === [a, b][e.p]) put[e.p].push(e); }); put.forEach((us, p) => us.forEach((u, i) => { u.x = S.N / 2 + (p ? 4.5 : -4.5) + (p ? 1 : -1) * (i / 6 | 0) * 0.7; u.y = S.N / 2 + (i % 6 - 2.5) * 0.7; u.order = { k: 'idle' }; u.queue = []; }));
    step(S, [0, 1].map((p) => ({ p, k: 'go', ids: put[p].map((u) => u.id), x: S.N / 2, y: S.N / 2, amove: true }))); for (let i = 0; i < 1800 && put.every((us) => us.some((u) => u.hp > 0)); i++) step(S); const left = put.map((us, p) => us.reduce((q, u) => q + Math.max(0, u.hp), 0) / (n[p] * stat(S, p, [a, b][p]).hp)); return left[0] - left[1]; };
  for (const [a, b] of [['warden', 'outrider'], ['warden', 'ironrider'], ['hewer', 'warden'], ['fowler', 'hewer'], ['outrider', 'fowler'], ['ironrider', 'hewer'], ['boltcart', 'warden'], ['skirmisher', 'fowler'], ['skirmisher', 'horsebow'], ['camel', 'ironrider'], ['camel', 'outrider'], ['ironrider', 'fowler'], ['ironrider', 'skirmisher'], ['hewer', 'skirmisher'], ['mangonel', 'fowler']]) it(`${a} beats ${b} at equal cost`, () => { expect((duel(a, b, 3) + duel(a, b, 4)) / 2).toBeGreaterThan(0); });
});
describe('the classic ladder', () => {
  it('asks for two buildings of the present age, or a castle, before the next one', () => {
    const S = two(), P = S.players[0], h = S.ents.find((e) => e.type === 'hall' && e.p === 0), s = S.starts[0], ask = () => apply(S, { p: 0, k: 'study', b: h.id, tech: 'charter' }); P.res = [9999, 9999, 9999, 9999]; expect(why(S, 0, 'charter')).toEqual({ proof: 2 }); expect(ask()).toBe(false);
    for (const [i, type] of ['yard', 'granary'].entries()) addBuilding(S, 0, type, s.x + 6, s.y - 4 + i * 4, true); run(S, 6); expect(why(S, 0, 'charter')).toBeNull(); expect(ask()).toBe(true); P.charter = 3; P.advancing = false; expect(ask()).toBe(false); addBuilding(S, 0, 'keep', s.x - 9, s.y, true); run(S, 6); expect(ask()).toBe(true); expect(PROOF.slice(1).every((l) => l.every((b) => BUILDINGS[b]))).toBe(true);
  });
  it('wants a barracks before a range, a blacksmith before a workshop, and black powder before cannons', () => {
    const S = two(), P = S.players[0], s = S.starts[0]; P.charter = 4; expect(why(S, 0, 'butts')).toEqual({ after: 'yard' }); expect(why(S, 0, 'workyard')).toEqual({ after: 'forge' }); addBuilding(S, 0, 'yard', s.x + 6, s.y, true); run(S, 6); expect(why(S, 0, 'butts')).toBeNull(); expect(why(S, 0, 'bombard')).toEqual({ needs: 'powder' }); expect(why(S, 0, 'guntower')).toEqual({ needs: 'gunworks' }); expect(why(S, 0, 'gunworks')).toEqual({ needs: 'powder' }); P.techs.powder = true; expect(why(S, 0, 'bombard')).toBeNull(); expect(why(S, 0, 'camel')).toEqual({ never: true }); expect(why(S, 0, 'own_korrund')).toEqual({ never: true }); expect(why(S, 0, 'firewagon')).toEqual({ never: true });
  });
  it('turns every militiaman into a man-at-arms when the study is done', () => { const S = two(), a = addUnit(S, 0, 'hewer', S.starts[0].x, S.starts[0].y + 5), hp = a.hp; expect(nameOf(S, 0, 'hewer')).toBe('Militia'); S.players[0].techs.foot2 = true; S.players[0].stats = {}; expect(nameOf(S, 0, 'hewer')).toBe('Man-at-Arms'); expect(stat(S, 0, 'hewer').hp).toBeGreaterThan(hp); expect(stat(S, 1, 'hewer').hp).toBe(hp); S.players[0].techs.elite = true; S.players[0].stats = {}; expect(nameOf(S, 0, 'own_aldermark')).toBe('Elite Dykeguard'); });
  it('lets only the plated realms ride paladins, and only the camel realms camels', () => { const S = createSim({ seed: 7, players: [{ realm: 'aldermark' }, { realm: 'oyuun' }] }); for (const P of S.players) { P.charter = 4; P.techs.heavy2 = true; } expect(why(S, 0, 'heavy3')).toBeNull(); expect(why(S, 1, 'heavy3')).toEqual({ never: true }); expect(why(S, 1, 'camel')).toBeNull(); });
});
describe('siege, powder and ships', () => {
  const field = (type, p, x, y, S) => { const u = addUnit(S, p, type, x, y); u.order = { k: 'idle' }; return u; }, open = () => { const S = two(); S.nodeK.fill(0); S.terrain.fill(0); S.height.fill(0); S.ver++; S.ents.filter((e) => e.unit && e.cls !== 'folk').forEach((e) => { e.hp = 0; }); run(S, 2); return S; };
  it('sets a trebuchet up before it throws, and packs it before it drives', () => { const S = open(), m = S.N / 2, t = field('stonecaster', 0, m, m, S), b = addBuilding(S, 1, 'cottage', m + 9 | 0, m | 0, true), hp = b.hp; step(S, [{ p: 0, k: 'go', ids: [t.id], id: b.id }]); run(S, 40); expect(t.up).toBeGreaterThan(30); expect(b.hp).toBe(hp); run(S, 160); expect(b.hp).toBeLessThan(hp); const x = t.x; step(S, [{ p: 0, k: 'go', ids: [t.id], x: m - 6, y: m }]); run(S, 40); expect(t.x).toBe(x); run(S, 60); expect(t.x).toBeLessThan(x); });
  it('spends a petard on the building it reaches', () => { const S = open(), m = S.N / 2 | 0, u = field('petard', 0, m, m, S), w = addBuilding(S, 1, 'wall', m + 3, m, true), hp = w.hp; step(S, [{ p: 0, k: 'go', ids: [u.id], id: w.id }]); run(S, 120); expect(S.byId.has(u.id)).toBe(false); expect(w.hp).toBeLessThan(hp - 100); });
  it('sends a heavy bolt through the first into the second', () => { const S = open(), m = S.N / 2, u = field('boltcart', 0, m, m, S), a = field('warden', 1, m + 5, m, S), b = field('warden', 1, m + 6.2, m, S); a.hold = b.hold = true; a.stance = b.stance = 3; step(S, [{ p: 0, k: 'go', ids: [u.id], id: a.id }]); run(S, 40); expect(b.hp).toBeLessThan(stat(S, 1, 'warden').hp); });
  it('cannot touch those at the foot of a tower without pitch holes', () => { const S = open(), m = S.N / 2 | 0, w = addBuilding(S, 0, 'tower', m, m, true), u = field('hewer', 1, m + 1.35, m + 0.5, S); u.hold = true; u.stance = 3; run(S, 100); expect(u.hp).toBe(stat(S, 1, 'hewer').hp); S.players[0].techs.pits = true; S.players[0].stats = {}; run(S, 100); expect(u.hp).toBeLessThan(stat(S, 1, 'hewer').hp); expect(w.hp).toBeGreaterThan(0); });
  it('mends an engine with wood', () => { const S = open(), v = folk(S)[0], r = field('breaker', 0, v.x + 1.5, v.y + 1.5, S); r.hp = 50; const wood = S.players[0].res[1]; step(S, [{ p: 0, k: 'go', ids: [v.id], id: r.id }]); run(S, 300); expect(r.hp).toBeGreaterThan(80); expect(S.players[0].res[1]).toBeLessThan(wood); });
  it('fishes from a trap that a ship built, and trades between docks', () => {
    const S = createSim({ seed: 5, map: 'sounds', players: [{ realm: 'aldermark' }, { realm: 'korrund' }] }), s = S.starts[0]; S.players[0].res = [0, 900, 0, 0]; S.players[0].charter = 2; const spot = (type, q, away = 0) => { let best = null, bd = 1e9; for (let y = 2; y < S.N - 5; y++) for (let x = 2; x < S.N - 5; x++) { const d = (x - q.x) ** 2 + (y - q.y) ** 2; if (d < bd && d > away && canPlace(S, 0, type, x, y)) { bd = d; best = [x, y]; } } return best; };
    const A = addBuilding(S, 0, 'harbour', ...spot('harbour', s), true), B = addBuilding(S, 1, 'harbour', ...spot('harbour', S.starts[1]), true); let w = null; for (let r = 1; r < 5 && !w; r++) for (let j = -r; j < 3 + r && !w; j++) for (let i = -r; i < 3 + r && !w; i++) if (S.paths.open(A.tx + i, A.ty + j, 50)) w = [A.tx + i + 0.5, A.ty + j + 0.5];
    const f = addUnit(S, 0, 'fishboat', ...w), at = spot('fishtrap', { x: w[0], y: w[1] }); expect(apply(S, { p: 0, k: 'build', ids: [folk(S)[0].id], type: 'fishtrap', x: at[0], y: at[1] })).toBe(false); expect(apply(S, { p: 0, k: 'build', ids: [f.id], type: 'fishtrap', x: at[0], y: at[1] })).toBe(true); run(S, 2600); expect(S.players[0].res[0]).toBeGreaterThan(5);
    const c = addUnit(S, 0, 'tradecog', ...w); step(S, [{ p: 0, k: 'go', ids: [c.id], id: B.id }]); expect(c.order.k).toBe('haul'); run(S, 3600); expect(S.players[0].res[3]).toBeGreaterThan(5);
  });
});
describe('orders', () => {
  it('cannot touch what belongs to someone else, or cost what is not there', () => { const S = two(); const h = S.ents.find((e) => e.type === 'hall' && e.p === 1); expect(apply(S, { p: 0, k: 'train', b: h.id, type: 'settler' })).toBe(false); expect(apply(S, { p: 0, k: 'go', ids: folk(S, 1).map((u) => u.id), x: 5, y: 5 })).toBe(false); S.players[1].res = [0, 0, 0, 0]; expect(apply(S, { p: 1, k: 'train', b: h.id, type: 'settler' })).toBe(false); expect(costOf(S, 0, 'charter')).toEqual([450, 0, 0, 0]); });
  it('survives nonsense', () => { const S = two(); for (const c of [{}, { p: 0 }, { p: 9, k: 'go' }, { p: 0, k: 'go', ids: 'x' }, { p: 0, k: 'go', ids: [1, 2, 3, 4], x: NaN, y: 2 }, { p: 0, k: 'build', type: 'nope', ids: [2] }, { p: 0, k: 'trade', give: 1.5, get: 0 }, { p: 0, k: 'train', b: 1, type: '__proto__' }]) expect(() => step(S, [c])).not.toThrow(); expect(Number.isFinite(fingerprint(S))).toBe(true); });
});
describe('the Long Fire', () => {
  it.each(Object.keys(MAPS))('can be reached by everybody in %s', (map) => { for (const n of [2, 4, 6]) for (const seed of [1, 2, 3, 4]) { const S = createSim({ seed, map, mode: 'longfire', players: Array.from({ length: n }, () => ({ realm: 'hallin' })) }), m = S.N / 2 | 0; if (S.built?.length) S.solid.fill(0); for (const s of S.starts) expect(S.paths.field(0, s.x, s.y + 3, 1, 1)[m * S.N + m], `${n} players, seed ${seed}`).toBeLessThan(1e9); } });
});
describe('defeat', () => {
  it('comes when no settler and no hall is left, whatever sheds still stand', () => {
    const S = two(), mine = S.ents.filter((e) => e.p === 1), hall = mine.find((e) => e.type === 'hall'); S.ents.push({ ...hall, id: 99999, type: 'cottage', size: 2 }); S.byId.set(99999, S.ents.at(-1));
    for (const e of mine) if (e.type === 'hall') e.hp = 0; run(S, 45); expect(S.over).toBe(null); for (const e of mine) if (e.cls === 'folk') e.hp = 0; run(S, 45); expect(S.over).toEqual({ team: 0, how: 'conquest' });
  });
});
describe('kinds of game', () => {
  it('works faster in a Quick March', () => { expect(stat(two({ mode: 'quickmarch' }), 0, 'eco').timber).toBeCloseTo(stat(two(), 0, 'eco').timber * 1.6); });
  it('has a short code for every land and game', () => { for (const map of Object.keys(MAPS)) for (const mode of Object.keys(MODES)) { const o = { map, size: 'large', mode, seed: 1234567 }; expect(fromCode(toCode(o))).toEqual(o); } expect(fromCode('nonsense!')).toBeNull(); expect(fromCode('ZZZ-22222')).toBeNull(); });
  it('keeps the truce until the first thaw', () => { const S = two({ mode: 'firstthaw' }), a = addUnit(S, 0, 'warden', S.starts[0].x + 0.5, S.starts[0].y + 5), b = addUnit(S, 1, 'warden', a.x + 0.7, a.y); run(S, 200); expect(b.hp).toBe(stat(S, 1, 'warden').hp); S.tick = S.cal.year - 1; run(S, 200); expect(S.truce).toBe(false); expect(Math.min(a.hp, b.hp)).toBeLessThan(stat(S, 1, 'warden').hp); });
  it('is won by holding the Long Fire', () => { const S = two({ mode: 'longfire' }), a = S.ents.find((e) => e.type === 'outrider' && e.p === 0); a.x = a.y = S.N / 2; a.order = { k: 'idle' }; run(S, 241 * 20); expect(S.over).toMatchObject({ team: 0, how: 'fire' }); });
  it('keeps what was set down in the editor: houses, soldiers, high ground and the climate', () => {
    const S = two({ map: 'meres' }), N = S.N, lift = new Uint8Array(N * N), m = N >> 1; for (let y = m - 4; y < m + 4; y++) for (let x = m - 4; x < m + 4; x++) lift[y * N + x] = 1; for (let y = m - 6; y < m + 6; y++) for (let x = m - 6; x < m + 6; x++) { S.terrain[y * N + x] = 0; S.nodeK[y * N + x] = 0; }
    const placed = [{ t: 'cottage', p: 0, x: m, y: m }, { t: 'ironrider', p: 1, x: m - 3, y: m - 3 }], file = JSON.parse(JSON.stringify(saveLand({ ...S, lift, air: 'desert', bare: false, name: 'Set', placed }))), r = readLand(file); expect(r.error).toBeUndefined(); expect(r.land.air).toBe('desert'); expect(r.land.lift[m * N + m]).toBe(1);
    const L = two({ land: file }); expect(L.air).toBe('desert'); expect(L.ents.filter((e) => e.type === 'cottage' && e.p === 0 && e.done).length).toBe(1); expect(L.ents.filter((e) => e.type === 'ironrider' && e.p === 1).length).toBe(1); expect(L.height[m * N + m]).toBeGreaterThan(1.5); expect(L.ents.filter((e) => e.type === 'hall').length).toBe(2);
    const folk = [0, 1].map((p) => ['settler', p, m - 2 + p * 3, m + 3]), B = two({ land: { ...file, bare: 1, placed: [...file.placed, ...folk] } }); expect(B.ents.filter((e) => e.type === 'hall').length).toBe(0); expect(B.ents.filter((e) => e.unit && e.p === 1).map((e) => e.type).sort()).toEqual(['ironrider', 'settler']);
  });
  it('lets a people without a Town Center raise one in any age, and only one', () => { const S = two({ map: 'wander' }); run(S, 2); expect(why(S, 0, 'hall')).toBe(null); const u = folk(S)[0]; let at = null; for (let r = 0; r < 14 && !at; r++) for (let y = -r; y <= r && !at; y++) for (let x = -r; x <= r && !at; x++) if (canPlace(S, 0, 'hall', (u.x | 0) + x, (u.y | 0) + y)) at = [(u.x | 0) + x, (u.y | 0) + y]; apply(S, { p: 0, k: 'build', ids: [u.id], type: 'hall', x: at[0], y: at[1] }); run(S, 4); expect(S.ents.some((e) => e.type === 'hall' && e.p === 0)).toBe(true); expect(why(S, 0, 'hall')).toEqual({ charter: 3 }); });
  it('lets a wandering people settle where it wants to', () => { const S = two({ map: 'wander' }); expect(S.ents.some((e) => e.type === 'hall')).toBe(false); expect(S.ents.filter((e) => e.type === 'settler' && e.p === 0).length).toBeGreaterThan(2); });
  it('plays a land made by hand, and refuses a broken one', () => { const S = two({ map: 'meres' }), file = JSON.parse(JSON.stringify(saveLand({ ...S, name: 'Test' }))), L = two({ land: file }); expect(L.N).toBe(S.N); expect(JSON.stringify(file).length).toBeLessThan(60000); run(L, 50); expect(readLand({ ...file, ground: 'zz' }).error).toBeTruthy(); expect(readLand({ ...file, starts: [[10, 10]] }).error).toBeTruthy(); expect(readLand(null).error).toBeTruthy(); });
});
