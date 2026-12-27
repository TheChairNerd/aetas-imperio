// Watching: a picture of a running match goes on exactly like the match itself, and spectators see everything but decide nothing.
import { describe, it, expect } from 'vitest';
import { createSim, step, fingerprint } from '../src/sim/sim.js';
import { REALMS } from '../src/sim/data.js';
import { pack, unpack, press, open } from '../src/net/snap.js';
import { createRoom } from '../server/referee.js';

const R = Object.keys(REALMS), setup = (n, more = {}) => ({ seed: 77, size: 'small', map: 'twinbanks', mode: 'conquest', land: null, limit: 150, age: 1, last: 8, winter: null, cheats: true, players: Array.from({ length: n }, (_, i) => ({ name: 'P' + i, realm: R[(i * 5) % R.length], team: i, ai: 'hard' })), ...more });
/** Where two pictures differ first, in a few letters; '' when they are the same. */
const apart = (a, b) => { if (a === b) return ''; const x = new Map(JSON.parse(a).all), y = new Map(JSON.parse(b).all); for (const k of new Set([...x.keys(), ...y.keys()])) { const p = JSON.stringify(x.get(k)) || '', q = JSON.stringify(y.get(k)) || ''; if (p === q) continue; let i = 0; while (p[i] === q[i]) i++; return `${k} at ${i}: ${p.slice(Math.max(0, i - 60), i + 40)} <> ${q.slice(Math.max(0, i - 60), i + 40)}`; } return 'the dice, or the order of things'; };
const LOOK = [{ k: 'look', by: 0 }], cheat = (p, what, more = {}) => ({ k: 'cheat', p, what, ...more });
/** Plays a match up to a moment, makes a copy the way a spectator gets it, and lets both go on: to the last digit the same. */
async function both(set, before, after, orders = {}) {
  const A = createSim(set); for (let i = 0; i < before; i++) step(A, orders[i] || []); const text = pack(A), sent = await press(text), B = unpack(await open(sent), set); expect(apart(text, pack(B))).toBe(''); expect(fingerprint(B)).toBe(fingerprint(A));
  step(A, LOOK); step(B, LOOK); for (let i = 1; i < after; i++) { const c = orders['+' + i] || []; step(A, c); step(B, c); if (i % 200 === 0 && fingerprint(A) !== fingerprint(B)) throw new Error('apart since step ' + i); } expect(apart(pack(A), pack(B))).toBe(''); return { A, B, text, sent };
}

describe.concurrent('a picture of a match', () => {
  it('goes on exactly like the match: two realms from the first age', async () => { const { A, sent } = await both(setup(2), 7000, 2400); expect(A.ents.length).toBeGreaterThan(40); expect(sent.length).toBeLessThan(120000); }, 40000);
  it('also on the water, in a harsh winter', async () => { const { A } = await both(setup(3, { map: 'islands', mode: 'greatwinter', age: 3 }), 6800, 2600); expect(A.year).toBeGreaterThan(0); }, 40000);
  it('also when something is learned at the very next step', async () => { await both(setup(2, { age: 5, mode: 'fullstores' }), 2000, 300, { '+1': [cheat(0, 'techs'), cheat(1, 'techs')] }); }, 40000);
  it('also in the last age, with governments, machines and missiles', async () => { const { A } = await both(setup(3, { age: 7, mode: 'fullstores' }), 5000, 2400, { 40: [cheat(0, 'nuke'), cheat(1, 'army', { n: 20 })], 900: [cheat(2, 'army', { n: 20 })] }); expect(A.players.some((p) => p.charter > 6)).toBe(true); }, 40000);
});

/** A table with a clock of its own. Every device plays its turns; whoever is asked for a picture sends it. */
function hall(names) {
  let t = 1000; const room = createRoom({ realms: R, now: () => t }), all = [];
  function device(name, watch = false) {
    const d = { name, watch, room: null, S: null, turns: [], next: 0, id: null, seat: null, opened: 0, snaps: 0, heard: [], lines: [], silent: false, tell: (m) => room.hear(d.pid, m), of: (k) => d.heard.filter((m) => m.t === k),
      play(max = 1e9) { while (d.S && d.turns.length && max--) { const c = d.turns.shift(); for (const q of c) if (q.k === 'look' && q.by === d.seat && !d.silent) { d.asked = (d.asked || 0) + 1; d.tell({ t: 'snap', id: d.id, turn: d.S.tick / 2, data: pack(d.S) }); } step(d.S, c); step(d.S, []); if (d.S.tick % 200 === 0) d.tell({ t: 'sum', tick: d.S.tick, h: fingerprint(d.S) }); } },
      hear(m) { if (m.t === 'room') d.room = m; else if (m.t === 'go') { const log = new Map(m.log); if (m.snap || !(m.id === d.id && m.from === d.next)) { d.id = m.id; d.S = m.snap ? unpack(m.snap, m.setup) : createSim(m.setup); d.turns = []; d.opened++; if (m.snap) d.snaps++; } for (let i = m.from; i < m.turn; i++) d.turns.push(log.get(i) || []); d.next = m.turn; d.seat = m.seat; } else if (m.t === 'turn') { if (d.id) { expect(m.n).toBe(d.next); d.turns.push(m.c || []); d.next++; } } else d.heard.push(m); },
      join() { d.send = (m) => d.hear(structuredClone(m)); d.pid = room.join({ key: 'key-of-' + name, name, realm: R[all.length % R.length], have: d.id ? d.next : -1, id: d.id, send: d.send, watch: d.watch }); return d; }, drop() { room.leave(d.pid, d.send); } }; all.push(d); return d.join();
  }
  const players = names.map((n) => device(n)); players[0].tell({ t: 'set', set: { seed: 77, size: 'small', cheats: true } });
  return { room, all, players, device, run(ms, each) { for (let i = 0; i < ms; i += 50) { t += 50; room.beat(); if (each) each(i); else for (const d of all) d.play(); } }, start() { players[0].tell({ t: 'start' }); room.close(); t += 2500; } };
}
const same = (...l) => { for (const d of l) { d.play(); expect(d.S.tick).toBe(l[0].S.tick); expect(fingerprint(d.S)).toBe(fingerprint(l[0].S)); } }, march = (d) => d.tell({ t: 'cmd', c: { k: 'go', ids: d.S.ents.filter((e) => e.p === d.seat && e.unit).map((e) => e.id).slice(0, 3), x: 30, y: 30, p: d.seat } });

describe('spectators at the table', () => {
  it('see the match from the start, count for nothing, and cannot give orders', () => {
    const h = hall(['Ada', 'Bo']), [a, b] = h.players, w = h.device('Wim', true); expect(a.room.seats).toHaveLength(2); expect(a.room.watchers).toMatchObject([{ name: 'Wim', heard: false, me: false }]); expect(w.room).toMatchObject({ watching: true, boss: false }); expect(a.of('news').at(-1)).toMatchObject({ text: 'Wim is watching', watch: w.pid });
    h.start(); expect(w.seat).toBe(-1); expect(w.S.players).toHaveLength(2); h.run(3000); march(a); w.tell({ t: 'cmd', c: { k: 'resign', p: 0 } }); w.tell({ t: 'still', on: true }); w.tell({ t: 'over' }); w.tell({ t: 'start' }); w.tell({ t: 'set', set: { seed: 3 } }); b.tell({ t: 'cmd', c: { k: 'look', by: 0 } }); h.run(3000); expect(h.room.room.match.still).toBeFalsy(); expect(a.S.players.every((p) => p.alive)).toBe(true); expect(h.room.room.match.log.flatMap(([, c]) => c).map((c) => c.k)).toEqual(['go']); same(a, b, w); expect(w.snaps).toBe(0);
  });
  it('may come in the middle, with a picture that one player sends, and stay in step', () => {
    const h = hall(['Ada', 'Bo']), [a, b] = h.players; h.start(); march(a); march(b); h.run(60000); expect(a.S.tick).toBeGreaterThan(1100); const w = h.device('Wim', true); expect(w.S).toBeNull(); h.run(300); expect([w.snaps, a.asked, b.asked]).toEqual([1, 1, undefined]); h.run(4000); march(b); h.run(4000); same(a, b, w);
    const v = h.device('Vera', true); h.run(100); expect([v.snaps, a.asked]).toEqual([1, 1]); same(a, v); w.drop(); h.run(5000); march(a); expect(a.room.watchers[0].away).toBe(true); w.join(); h.run(500); expect(w.opened).toBe(1); same(a, b, v, w); expect(h.room.room.match.odd).toBe(0);
  });
  it('get their picture also while the clock is stopped, or when the first device does not answer', () => {
    const h = hall(['Ada', 'Bo']), [a, b] = h.players; h.start(); h.run(40000); a.tell({ t: 'still', on: true }); h.run(1000); const n = a.next, w = h.device('Wim', true); h.run(1000); expect(w.snaps).toBe(1); expect(a.next).toBe(n + 1); same(a, b, w); a.tell({ t: 'still', on: false }); h.run(40000); a.silent = true; const v = h.device('Vera', true); h.run(7000); expect(v.S).toBeNull(); h.run(2000); expect([v.snaps, b.asked]).toEqual([1, 1]); same(a, b, v, w);
    b.silent = true; h.run(40000); const u = h.device('Uli', true); h.run(17000); expect(u.S).toBeTruthy(); expect(u.snaps).toBe(0); same(a, u);      // nobody answers: everything from the first day
  });
  it('are set right when their device has gone astray, and never change what the players agree on', () => {
    const h = hall(['Ada', 'Bo']), [a, b] = h.players, w = h.device('Wim', true); h.start(); h.run(35000); w.S.players[0].res[0] += 500; w.S.ents[0].x += 1; h.run(25000); expect(w.opened).toBe(2); expect([a.opened, b.opened]).toEqual([1, 1]); same(a, b, w);
  });
  it('are heard only when a player lets them in, and can be taken out again', () => {
    const h = hall(['Ada', 'Bo']), [a, b] = h.players, w = h.device('Wim', true), v = h.device('Vera', true), vox = (d) => d.of('vox').length + d.of('rtc').length; w.tell({ t: 'say', text: 'good luck' }); expect(a.of('say')).toHaveLength(1); h.start(); h.run(500);
    w.tell({ t: 'say', text: 'he comes from the north' }); w.tell({ t: 'vox', to: [a.pid, v.pid], d: { n: 1 } }); a.tell({ t: 'vox', to: [b.pid, w.pid], d: { n: 1 } }); a.tell({ t: 'rtc', to: w.pid, d: { k: 'want' } }); expect(a.of('say')).toHaveLength(1); expect(v.of('say').at(-1)).toMatchObject({ text: 'he comes from the north', quiet: true }); expect([vox(a), vox(b), vox(w), vox(v)]).toEqual([0, 1, 0, 0]);
    w.tell({ t: 'hear', pid: w.pid, on: true }); expect(a.room.watchers[0].heard).toBe(false); w.tell({ t: 'ask' }); w.tell({ t: 'ask' }); expect(b.of('news').filter((m) => m.ask)).toHaveLength(1);
    b.tell({ t: 'hear', pid: w.pid, on: true }); expect(w.room.watchers.map((x) => x.heard)).toEqual([true, false]); expect(a.of('news').at(-1).text).toBe('Bo lets Wim talk with you'); w.tell({ t: 'vox', to: [a.pid, b.pid, v.pid], d: { n: 2 } }); a.tell({ t: 'vox', to: [w.pid, v.pid], d: { n: 2 } }); w.tell({ t: 'say', text: 'hello' }); expect([vox(a), vox(b), vox(w), vox(v)]).toEqual([1, 2, 1, 0]); expect(a.of('say').at(-1)).toMatchObject({ text: 'hello', from: w.pid, quiet: false });
    a.tell({ t: 'say', text: 'psst', to: 'team' }); expect(w.of('say').some((m) => m.text === 'psst')).toBe(false); a.tell({ t: 'hear', pid: w.pid, on: false }); w.tell({ t: 'vox', to: [a.pid], d: { n: 3 } }); w.tell({ t: 'say', text: 'still there?' }); expect(vox(a)).toBe(1); expect(a.of('say').at(-1).text).not.toBe('still there?');
    b.tell({ t: 'drop', pid: v.pid }); expect(a.room.watchers).toHaveLength(2); a.tell({ t: 'drop', pid: v.pid }); expect(a.room.watchers).toHaveLength(1); expect(v.of('bye').at(-1).why).toMatch(/removed/);
  });
  it('can sit down between matches, players can stand up, and strangers are told that they may watch', () => {
    const h = hall(['Ada', 'Bo']), [a, b] = h.players, w = h.device('Wim', true); w.tell({ t: 'sit' }); expect(a.room.seats.map((s) => s.name)).toEqual(['Ada', 'Bo', 'Wim']); expect(w.room).toMatchObject({ watching: false, watchers: [] }); b.tell({ t: 'stand' }); a.tell({ t: 'stand' }); expect(a.room.seats.map((s) => s.name)).toEqual(['Ada', 'Wim']); expect(b.room.watching).toBe(true); h.start(); expect(b.seat).toBe(-1); expect(w.seat).toBe(1);
    const e = h.device('Eve'); expect(e.of('full')[0]).toMatchObject({ watch: true }); h.run(1000); same(a, w, b); a.tell({ t: 'quit' }); w.tell({ t: 'quit' }); h.run(200); expect(b.of('bye')[0].why).toMatch(/players have left/); expect(h.room.empty).toBe(true);
  });
});
