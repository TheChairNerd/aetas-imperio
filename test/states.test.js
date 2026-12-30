// Governments, what their buildings can do in the Space Age, Defcon and the missiles.
import { describe, it, expect } from 'vitest';
import { createSim, step, stat, apply, addUnit, addBuilding, nameOf, canPlace, fingerprint } from '../src/sim/sim.js';
import { BUILDINGS, REALMS, TPS } from '../src/sim/data.js';
import { powerOf, lineOf, works, whyNot, nukeCost, KINDS, NUKES, REVOLT, AFTER, COUNT } from '../src/sim/state.js';
import { powerOf as shown, BLOCKS } from '../src/blocks/index.js';

const A = 'vessany', W = 'hallin', C = 'korrund', run = (S, n) => { for (let i = 0; i < n; i++) step(S); return S; };
const flat = (realms, o = {}) => { const S = createSim({ seed: 7, age: 8, cheats: true, players: realms.map((realm) => ({ realm })), ...o }); S.terrain.fill(0); S.nodeK.fill(0); S.nodeA.fill(0); S.height.fill(0); S.ver++; for (const e of S.ents) if (e.unit && e.cls !== 'folk') e.hp = 0; for (const p of S.players) p.res = [9999, 9999, 9999, 9999]; step(S); return S; };
const hall = (S, p) => S.ents.find((e) => e.type === 'hall' && e.p === p), heard = (S, n, k) => { const all = []; for (let i = 0; i < n; i++) { step(S); all.push(...S.events.filter((e) => e.k === k)); } return all; };

describe('governments', () => {
  it('know the same powers as the models', () => { for (const k of Object.keys(BUILDINGS)) { expect(BLOCKS[k], k).toBeTruthy(); for (const l of KINDS) for (const a of [7, 8]) expect(powerOf(k, a, l), `${k} ${l} ${a}`).toBe(shown({ key: k, a, l })); } });
  it('are spread evenly, and name their houses', () => { const n = { fm: 0, ws: 0, co: 0 }; for (const r of Object.keys(REALMS)) n[lineOf(r)]++; expect(n).toEqual({ fm: 4, ws: 4, co: 4 }); const S = flat([A, C], { age: 6 }); expect(nameOf(S, 0, 'abbey')).toBe('Bank'); expect(nameOf(S, 1, 'hall')).toBe("Workers' Hall"); S.players[1].charter = 8; expect(nameOf(S, 1, 'field')).toBe('Organic Processing Plant'); expect(nameOf(flat([A, C], { age: 5 }), 0, 'hall')).toBe('City Hall'); });
  it('are chosen freely once, and then only by a revolution', () => {
    const S = flat([A, C], { age: 6 }), P = S.players[0], folk = S.ents.filter((e) => e.p === 0 && e.cls === 'folk'), h = hall(S, 0); expect(apply(S, { p: 0, k: 'govern', line: 'ws' })).toBe(true); expect([P.line, P.chose, P.revolt]).toEqual(['ws', true, 0]); expect(whyNot(S, 0, 'ws')).toEqual({ same: true });
    apply(S, { p: 0, k: 'go', ids: folk.map((u) => u.id), x: h.x + 14, y: h.y }); apply(S, { p: 0, k: 'train', b: h.id, type: 'settler' }); const gold = P.res[3]; expect(apply(S, { p: 0, k: 'govern', line: 'co' })).toBe(true); expect(P.res[3]).toBe(gold - REVOLT.cost[3]); const at = folk.map((u) => u.x); run(S, 200); expect(folk.every((u, i) => Math.abs(u.x - at[i]) < 0.6)).toBe(true); expect(h.queue).toHaveLength(1); expect(P.line).toBe('ws');
    run(S, REVOLT.time * TPS); expect([P.line, P.revolt]).toEqual(['co', 0]); expect(folk[0].x).toBeGreaterThan(at[0] + 1); expect(whyNot(S, 0, 'fm')).toEqual({ once: true }); P.charter = 7; expect(whyNot(S, 0, 'fm')).toBe(null); P.res[3] = 10; expect(apply(S, { p: 0, k: 'govern', line: 'fm' })).toBe(false);
  });
  it('do not exist before the Industrial Age', () => { const S = flat([A, C], { age: 5 }); expect(apply(S, { p: 0, k: 'govern', line: 'ws' })).toBe(false); expect(whyNot(flat([A, C], { age: 4, last: 4 }), 0, 'ws')).toEqual({ never: true }); });
});

describe('buildings that fly', () => {
  it('take off, cross water, land where they were told, and free the ground they left', () => {
    const S = flat([A, C]), b = addBuilding(S, 0, 'yard', 20, 30, true), x = 40, y = 30; for (let j = 0; j < S.N; j++) for (let i = 28; i < 34; i++) S.terrain[j * S.N + i] = 4; S.ver++; expect(canPlace(S, 0, 'yard', 20, 30)).toBe(false); expect(apply(S, { p: 0, k: 'fly', ids: [b.id], x, y, tile: true })).toBe(true); run(S, 40); expect(b.sky).toBe(2); expect(b.air).toBe(true); expect(canPlace(S, 0, 'yard', 20, 30)).toBe(true);
    run(S, 20 / 1.6 * TPS + 60); expect([b.tx, b.ty, b.sky, b.air]).toEqual([x, y, 0, false]); expect(S.at[31 * S.N + 41]).toBe(b.id); expect(S.solid[31 * S.N + 41]).toBe(1); expect(S.at[31 * S.N + 21]).toBe(0);
  });
  it('do nothing else meanwhile, and swords do not reach them', () => {
    const S = flat([A, C]), b = addBuilding(S, 0, 'yard', 20, 30, true); apply(S, { p: 0, k: 'train', b: b.id, type: 'trooper' }); expect(b.queue).toHaveLength(1); apply(S, { p: 0, k: 'lift', ids: [b.id] }); run(S, 40); const left = b.queue[0].left, sword = addUnit(S, 1, 'hewer', 21, 34), gun = addUnit(S, 1, 'trooper', 24, 36); sword.stance = 3; gun.stance = 3; run(S, 200); expect(b.queue[0].left).toBe(left); const hp = b.hp;
    apply(S, { p: 1, k: 'go', ids: [sword.id], id: b.id }); run(S, 200); expect(b.hp).toBe(hp); apply(S, { p: 1, k: 'go', ids: [gun.id], id: b.id }); run(S, 200); expect(b.hp).toBeLessThan(hp); sword.hp = gun.hp = 0; apply(S, { p: 0, k: 'land', ids: [b.id] }); run(S, 60); expect([b.sky, b.tx, b.ty]).toEqual([0, 20, 30]); run(S, 40); expect(b.queue[0]?.left ?? 0).toBeLessThan(left);
  });
  it('all of a town move together and never land on each other', () => {
    const S = flat([A, C]), all = [0, 1, 2, 3, 4, 5].map((i) => addBuilding(S, 0, i % 2 ? 'cottage' : 'yard', 14 + (i % 3) * 4, 28 + (i / 3 | 0) * 4, true)); expect(apply(S, { p: 0, k: 'fly', ids: all.map((b) => b.id), x: 36, y: 40 })).toBe(true); run(S, 900); const used = new Set(); for (const b of all) { expect(b.sky).toBe(0); expect(b.x).toBeGreaterThan(26); for (let j = b.ty; j < b.ty + b.size; j++) for (let i = b.tx; i < b.tx + b.size; i++) { const k = j * S.N + i; expect(used.has(k)).toBe(false); used.add(k); expect(S.at[k]).toBe(b.id); } }
  });
  it('put their people out before they go, and stay up when there is no room', () => {
    const S = flat([A, C]), k = addBuilding(S, 0, 'keep', 20, 30, true), u = addUnit(S, 0, 'trooper', 22, 36); apply(S, { p: 0, k: 'go', ids: [u.id], id: k.id, enter: true }); run(S, 80); expect(u.in).toBe(k.id); apply(S, { p: 0, k: 'lift', ids: [k.id] }); expect(u.in).toBe(0); run(S, 40); S.terrain.fill(4); const e = (apply(S, { p: 0, k: 'land', ids: [k.id] }), S.events.filter((q) => q.k === 'noroom')); expect(e).toHaveLength(1); expect(k.sky).toBe(2);
  });
  it('are only those of the free market in the Space Age', () => { for (const [realm, age, ok] of [[A, 8, true], [A, 7, false], [W, 8, false], [C, 8, false]]) { const S = flat([realm, C], { age }); expect(apply(S, { p: 0, k: 'lift', ids: [hall(S, 0).id] }), realm + age).toBe(ok); } });
});

describe('buildings that mend', () => {
  it('get whole by themselves, but not while they are shot at', () => { const S = flat([W, A]), [a, b] = [0, 1].map((p) => addBuilding(S, p, 'yard', 20 + p * 8, 30, true)); a.hp = b.hp = 200; a.hitAt = b.hitAt = S.tick; run(S, 9 * TPS); expect(a.hp).toBe(200); run(S, 70 * TPS); expect(a.hp).toBe(stat(S, 0, 'yard').hp); expect(b.hp).toBe(200); });
});

describe('buildings that hide', () => {
  it('lose only a tenth behind closed doors, and nobody works there', () => {
    const S = flat([C, A]), b = addBuilding(S, 0, 'yard', 20, 30, true), foe = [0, 1, 2].map((i) => addUnit(S, 1, 'tank', 28, 30 + i)); apply(S, { p: 0, k: 'train', b: b.id, type: 'trooper' }); foe.forEach((u) => { u.stance = 3; }); expect(apply(S, { p: 0, k: 'hide', ids: [b.id], on: true })).toBe(true); expect(works(b)).toBe(false); run(S, 80); expect(b.hid).toBe(2); const hp = b.hp, left = b.queue[0].left;
    apply(S, { p: 1, k: 'go', ids: foe.map((u) => u.id), id: b.id }); run(S, 200); const lost = hp - b.hp, open = flat([A, A]), o = addBuilding(open, 0, 'yard', 20, 30, true), them = [0, 1, 2].map((i) => addUnit(open, 1, 'tank', 28, 30 + i)); them.forEach((u) => { u.stance = 3; }); run(open, 81); const full = o.hp; apply(open, { p: 1, k: 'go', ids: them.map((u) => u.id), id: o.id }); run(open, 100); expect(lost).toBeGreaterThan(0); expect(lost).toBeLessThan((full - o.hp) * 0.3); expect(b.hid).toBe(2); expect(b.queue[0].left).toBe(left); foe.forEach((u) => { u.hp = 0; }); apply(S, { p: 0, k: 'hide', ids: [b.id], on: false }); run(S, 70); expect(b.hid).toBe(0); run(S, 10); expect(b.queue[0].left).toBeLessThan(left);
  });
  it('make villagers with full hands wait until somebody opens', () => { const S = flat([C, A]), h = hall(S, 0), u = S.ents.find((e) => e.p === 0 && e.cls === 'folk'); u.load = 8; u.loadRes = 1; u.order = { k: 'drop', then: null }; apply(S, { p: 0, k: 'hide', all: true, on: true }); run(S, 200); expect(u.order.k).toBe('drop'); const wood = S.players[0].res[1]; apply(S, { p: 0, k: 'hide', all: true, on: false }); run(S, 300); expect(h.hid).toBe(0); expect(S.players[0].res[1]).toBe(wood + 8); });
  it('may close during Defcon, and that is what they are for', () => {
    const S = flat([C, A]), b = addBuilding(S, 0, 'yard', 20, 30, true), base = addBuilding(S, 1, 'missiles', 34, 34, true); apply(S, { p: 0, k: 'hide', ids: [b.id], on: true }); run(S, 80); expect(b.hid).toBe(2); base.armed = 'fm'; expect(apply(S, { p: 1, k: 'launch', ids: [base.id], x: 10, y: 10 })).toBe(true); run(S, COUNT * TPS - 1); expect(S.defcon).toBe(0); expect(b.hid).toBe(2); run(S, 3); expect(S.defcon).toBeGreaterThan(0); run(S, 70); expect(b.hid).toBe(2); apply(S, { p: 0, k: 'hide', ids: [b.id], on: false }); run(S, 70); expect(b.hid).toBe(0); expect(apply(S, { p: 0, k: 'hide', ids: [b.id], on: true })).toBe(true);
    expect(heard(S, (NUKES.fm.warn + AFTER) * TPS, 'allclear')).toHaveLength(1); expect(S.defcon).toBe(0); expect(b.hid).toBe(2);
  });
  it('come through a nuke that flattens the open ones beside them, also those of a computer', () => {
    const S = flat([C, A]), a = addBuilding(S, 0, 'yard', 20, 30, true), b = addBuilding(S, 0, 'yard', 24, 30, true); b.hid = 2; b.hidAt = -999; S.nukes.push({ id: 9999, p: 1, kind: 'fm', x: 23.5, y: 31.5, hx: 23.5, hy: 31.5, from: [5, 5], at: S.tick, end: S.tick + 10, r: NUKES.fm.r }); const full = b.hp; run(S, 12); expect(a.hp).toBeLessThanOrEqual(0); expect(b.hp).toBeGreaterThan(full * 0.7); expect(b.hp).toBeLessThan(full);
    const Q = flat([C, A]), h = addBuilding(Q, 0, 'yard', 20, 30, true); Q.players[0].ai = 'hard'; Q.nukes.push({ id: 9999, p: 1, kind: 'fm', x: 21, y: 31, hx: 21, hy: 31, from: [5, 5], at: Q.tick, end: Q.tick + 400, r: NUKES.fm.r }); run(Q, 390); expect(h.hid).toBe(2); run(Q, 200); expect(h.hp).toBeGreaterThan(0); expect(h.hid).toBe(0);
  });
});

describe('missiles', () => {
  it('are ordered one at a time, cost what the government asks, and dearer contracts follow each other', () => { const S = flat([A, W]), b = addBuilding(S, 0, 'missiles', 20, 30, true), c = nukeCost(S, 0); expect(apply(S, { p: 0, k: 'arm', ids: [b.id] })).toBe(true); expect(apply(S, { p: 0, k: 'arm', ids: [b.id] })).toBe(false); expect(nukeCost(S, 0)[3]).toBe(c[3] + NUKES.fm.more); apply(S, { p: 0, k: 'cancel', b: b.id, n: 0 }); expect(nukeCost(S, 0)).toEqual(c); apply(S, { p: 0, k: 'arm', ids: [b.id] }); expect(b.armed).toBe(''); run(S, NUKES.fm.time * TPS + 2); expect(b.armed).toBe('fm'); });
  it('strike friend and foe after the siren, and leave poison', () => {
    const S = flat([A, W]), b = addBuilding(S, 0, 'missiles', 12, 12, true), home = addBuilding(S, 1, 'cottage', 39, 39, true), big = addBuilding(S, 1, 'keep', 41, 36, true), mine = addUnit(S, 0, 'trooper', 40, 42), foe = addUnit(S, 1, 'trooper', 38, 40), off = addUnit(S, 1, 'trooper', 52, 40), full = big.hp; for (const u of [mine, foe, off]) u.stance = 3; b.armed = 'fm'; apply(S, { p: 0, k: 'launch', ids: [b.id], x: 40, y: 40 }); run(S, COUNT * TPS + 1); expect(b.armed).toBe(''); run(S, NUKES.fm.warn * TPS - 5); expect(home.hp).toBeGreaterThan(0); run(S, 10); expect([mine.hp, foe.hp, home.hp].every((v) => v <= 0)).toBe(true); expect(off.hp).toBeGreaterThan(0); expect(big.hp).toBeGreaterThan(0); expect(big.hp).toBeLessThan(full * 0.45);
    expect(S.poison).toHaveLength(1); const u = addUnit(S, 1, 'trooper', 40, 44), t = addUnit(S, 1, 'tank', 42, 44), th = t.hp; u.stance = t.stance = 3; run(S, 30 * TPS); expect(u.hp).toBeLessThanOrEqual(0); expect(t.hp).toBe(th); run(S, 40 * TPS); expect(S.poison).toHaveLength(0);
  });
  it('of the social democrats are clean but slow, those of the state may miss', () => { const S = flat([W, C]), [a, b] = [0, 1].map((p) => addBuilding(S, p, 'missiles', 8 + p * 50, 8, true)), go = (b) => { apply(S, { p: b.p, k: 'launch', ids: [b.id], x: 30, y: 30 }); b.aim.end = S.tick; step(S); }; a.armed = 'ws'; b.armed = 'co'; go(a); const w = S.nukes[0]; expect(w.end - w.at).toBe(40 * TPS); expect([w.hx, w.hy]).toEqual([30, 30]); let far = 0; for (let i = 0; i < 12; i++) { b.armed = 'co'; go(b); const m = S.nukes.at(-1); far = Math.max(far, Math.abs(m.hx - 30) + Math.abs(m.hy - 30)); expect(Math.abs(m.hx - 30)).toBeLessThanOrEqual(4); } expect(far).toBeGreaterThan(1); S.nukes = [w]; run(S, 40 * TPS + 2); expect(S.poison).toHaveLength(0); });
  it('can be flown away from', () => { const S = flat([W, A]), b = addBuilding(S, 0, 'missiles', 12, 12, true), h = addBuilding(S, 1, 'cottage', 40, 40, true); b.armed = 'ws'; apply(S, { p: 0, k: 'launch', ids: [b.id], x: 41, y: 41 }); apply(S, { p: 1, k: 'fly', ids: [h.id], x: 41, y: 55 }); run(S, 51 * TPS); expect(h.hp).toBe(stat(S, 1, 'cottage').hp); });
  it('keep the peace of a truce', () => { const S = flat([A, W], { mode: 'firstthaw' }), b = addBuilding(S, 0, 'missiles', 8, 8, true); b.armed = 'fm'; expect(apply(S, { p: 0, k: 'launch', ids: [b.id], x: 30, y: 30 })).toBe(false); });
  it('a Nuclear Plant that is shot down poisons the ground, one taken apart in peace does not', () => { for (const [age, how, n] of [[7, 'shot', 1], [7, 'peace', 0], [8, 'shot', 0], [6, 'shot', 0]]) { const S = flat([A, W], { age }), b = addBuilding(S, 0, 'plant', 30, 30, true); if (how === 'peace') apply(S, { p: 0, k: 'raze', id: b.id }); else b.hp = 0; step(S); expect(S.poison, age + how).toHaveLength(n); } });
});

it('without villagers no door stays shut and no ship stays up, so that every match comes to an end', () => {
  for (const [realm, k] of [[C, 'hid'], [A, 'sky']]) {
    const S = flat([realm, W]), h = hall(S, 0), order = () => apply(S, k === 'hid' ? { p: 0, k: 'hide', ids: [h.id], on: true } : { p: 0, k: 'lift', ids: [h.id] }); run(S, 5); expect(order()).toBe(true); run(S, 60 * TPS); expect(h[k]).toBe(2); for (const u of S.ents) if (u.p === 0 && u.cls === 'folk') u.hp = 0;
    run(S, 30 * TPS); expect(h[k]).toBe(2); expect(heard(S, 25 * TPS, 'forsaken').map((e) => e.p)).toEqual([0]); expect(h[k]).toBe(0); expect(works(h)).toBe(true); expect(order()).toBe(false); expect(S.players[0].alive).toBe(true);
    S.players[0].res[0] = 500; apply(S, { p: 0, k: 'train', b: h.id, type: 'settler' }); run(S, 40 * TPS); expect(S.ents.some((u) => u.p === 0 && u.cls === 'folk')).toBe(true); expect(order()).toBe(true);
  }
});

it('computers rule by themselves, and every device sees the same', () => {
  const o = { seed: 11, age: 8, mode: 'fullstores', cheats: true, players: [{ realm: A, ai: 'hard' }, { realm: W, ai: 'hard' }, { realm: C, ai: 'hard' }] }, n = {}, all = (S, p, f) => S.ents.filter((e) => !e.unit && e.p === p && f(e)).map((e) => e.id);
  const orders = (S, i) => (i === 300 ? [0, 1, 2].map((p) => ({ p, k: 'cheat', what: 'house', type: 'missiles', x: S.starts[p].x, y: S.starts[p].y })) : i === 320 ? [0, 1, 2].map((p) => ({ p, k: 'cheat', what: 'nuke' })) : i === 400 ? [{ p: 2, k: 'hide', all: true, on: true }, { p: 0, k: 'fly', ids: all(S, 0, (e) => e.type === 'cottage'), x: S.starts[0].x + 6, y: S.starts[0].y + 6 }] : i === 700 || i === 1500 ? [{ p: i === 700 ? 0 : 2, k: 'launch', ids: all(S, i === 700 ? 0 : 2, (e) => e.type === 'missiles'), ...((h) => ({ x: h.x + 6, y: h.y + 2 }))(S.starts[i === 700 ? 0 : 2]) }] : i === 1800 ? [{ p: 1, k: 'cheat', what: 'line', line: 'co' }] : []);
  const S = createSim(o), T = createSim(o); for (let i = 0; i < 2600; i++) { step(S, orders(S, i)); step(T, orders(T, i)); for (const e of S.events) n[e.k] = (n[e.k] || 0) + 1; if (i % 100 === 0) expect(fingerprint(S), 'step ' + i).toBe(fingerprint(T)); }
  expect(S.players.every((p) => p.chose)).toBe(true); for (const k of ['launch', 'nuke', 'shut', 'opened', 'defcon', 'poison']) expect(n[k], k).toBeGreaterThan(0);
}, 60000);
