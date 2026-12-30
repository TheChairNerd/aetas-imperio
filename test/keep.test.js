// What a player has reached stays: no scene of a story takes anything from the stores, and a match that is played alone goes on from the very moment at which the page was closed.
import { describe, it, expect, beforeEach } from 'vitest';
import { play } from './tale.js';
import { CAMPAIGNS } from '../src/campaign/index.js';
import { createSim, step, fingerprint } from '../src/sim/sim.js';
import { pack, unpack } from '../src/net/snap.js';
import { createKeeper, take, peek, forget, runs } from '../src/keep.js';

const chapters = CAMPAIGNS[0].chapters, wait = (ms) => new Promise((r) => setTimeout(r, ms));
describe('the stores during a story', () => {
  const S = () => createSim(chapters[0].setup({ line: 'ws', name: 'Ada' })), goods = (s, ...l) => step(s, l.map((q) => ({ k: 'tale', p: 0, what: 'goods', ...q })));
  it('keep what is more than a scene brings', () => { const s = S(); s.players[0].res = [900, 10, 0, 3000]; goods(s, { res: [420, 380, 100, 380], set: true }); expect(s.players[0].res).toEqual([900, 380, 100, 3000]); });
  it('are never made smaller by a scene', () => { const s = S(); s.players[0].res = [50, 50, 50, 50]; goods(s, { res: [-20, 5, 0, 0] }); expect(s.players[0].res).toEqual([50, 55, 50, 50]); });
  it('get gifts on top of what was gathered in every chapter that lifts them', () => { for (const c of chapters) for (const s of c.steps) for (const f of [s.enter, s.out]) { const t = String(f || ''); for (const [, l] of t.matchAll(/c\.goods\(([^)]*)\)/g)) expect(l.split(',').every((v) => +v >= 0), c.id + ' ' + s.id + ': ' + l).toBe(true); if (/c\.stock\(/.test(t)) expect(t, c.id + ' ' + s.id).toMatch(/c\.goods\(/); } });
});

describe('a chapter whose page is closed again and again', () => {
  for (const ch of chapters) it(`${ch.n} · ${ch.title}`, () => { const r = play(ch, { minutes: 45, close: 777 }); expect([r.lost, r.step, r.goals]).toEqual(['', undefined, []]); expect(r.won).toBe(true); expect(r.closed).toBeGreaterThan(1); expect(r.taken).toEqual([]); }, 60000);
});

describe('a match that is kept on the device', () => {
  const setup = { seed: 9, size: 'small', map: 'twinbanks', mode: 'conquest', limit: 100, age: 1, last: 8, spots: 'teams', cheats: true, players: [{ name: 'Ada', realm: 'aldermark', team: 0, ai: 'normal' }, { name: 'Hild', realm: 'korrund', team: 1, ai: 'normal' }] };
  const box = new Map(), ears = {}; let full = false; const hear = { addEventListener: (k, f) => { (ears[k] ||= new Set()).add(f); }, removeEventListener: (k, f) => ears[k]?.delete(f) }, ring = (k) => [...(ears[k] || [])].forEach((f) => f());
  globalThis.localStorage = { getItem: (k) => box.get(k) ?? null, setItem(k, v) { if (full) throw new Error('full'); box.set(k, String(v)); }, removeItem: (k) => box.delete(k) }; globalThis.document ||= { hidden: false, ...hear }; Object.assign(globalThis, hear);
  const match = (S) => ({ S, stopped: false, memo: () => ({ orders: [{ k: 'stop', p: 0, ids: [1] }], screen: { eye: [1, 2, 3, 4] }, tale: null }) }), run = (S, n) => { for (let i = 0; i < n; i++) step(S, []); return S; }; beforeEach(() => { box.clear(); full = false; });
  it('goes on exactly as it would have gone on', async () => {
    const S = run(createSim(setup), 900), k = createKeeper('solo', match(S), { setup, head: () => ({ room: { map: 'twinbanks' } }) }); await wait(30); expect(peek('solo')).toMatchObject({ tick: 900, room: { map: 'twinbanks' } }); expect(peek('solo').data).toBe(undefined);
    run(S, 100); globalThis.document.hidden = true; ring('visibilitychange'); globalThis.document.hidden = false; expect(peek('solo').tick).toBe(1000); /* at once, without waiting for anything */ const q = await take('solo'); expect(q.orders).toEqual([{ k: 'stop', p: 0, ids: [1] }]); expect(q.screen.eye).toEqual([1, 2, 3, 4]); expect(q.state.tick).toBe(1000); expect(fingerprint(q.state)).toBe(fingerprint(S));
    run(S, 50); k.stop(); await wait(30); expect(peek('solo').tick).toBe(1050); expect(JSON.parse(box.get('hm-now-solo')).data[0]).toBe('1'); expect(ears.pagehide.size + ears.visibilitychange.size).toBe(0);
  });
  it('is written when the page closes, and the older one that comes late does not win', async () => { const S = run(createSim(setup), 100), k = createKeeper('solo', match(S), { setup }); run(S, 40); ring('pagehide'); await wait(40); expect(peek('solo').tick).toBe(140); k.drop(); expect(peek('solo')).toBe(null); });
  it('is forgotten when it is over', async () => { const S = run(createSim(setup), 60), k = createKeeper('solo', match(S), { setup }); await wait(20); expect(peek('solo')).toBeTruthy(); S.over = { team: 0, how: 'x' }; k.keep(); expect(peek('solo')).toBe(null); k.stop(); expect(peek('solo')).toBe(null); });
  it('says so once when there is no room', async () => { full = true; let n = 0; const k = createKeeper('solo', match(createSim(setup)), { setup, full: () => n++ }); k.keep(true); k.keep(true); await wait(20); expect(n).toBe(1); k.drop(); });
  it('goes on in a newer version of the game', async () => {
    const S = run(createSim(setup), 2400), k = createKeeper('solo', match(S), { setup }); await wait(30); k.stop(); await wait(30); const text = pack(S), j = JSON.parse(text), less = JSON.parse(JSON.stringify(j)), of = (key) => { const v = less.all.find(([n]) => n === key)[1]; return v.$a || v; }; // an older version did not know these yet
    less.all = less.all.filter(([n]) => !['price', 'nukes', 'defcon'].includes(n)); for (const p of of('players')) { delete p.calm; delete p.res2; } for (const e of of('ents')) { delete e.was; delete e.stall; delete e.bound; }
    expect(runs(JSON.stringify(less), setup)).toBe(true); const T = unpack(JSON.stringify(less), setup, true); run(T, 1200); expect(T.ents.every((e) => Number.isFinite(e.x) && Number.isFinite(e.hp))).toBe(true); expect(T.players[0].res.every(Number.isFinite)).toBe(true); expect(runs('{"dice":1,"all":[["ents",[{"x":null}]]]}', setup)).toBe(false);
    const was = JSON.parse(box.get('hm-now-solo')); box.set('hm-now-solo', JSON.stringify({ ...was, rules: 'another' })); const q = await take('solo'); expect(q.state.tick).toBe(2400); forget('solo'); expect(await take('solo')).toBe(null);
  });
});
