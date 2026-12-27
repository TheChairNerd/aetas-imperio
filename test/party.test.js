// The party: several devices play the numbered turns of one referee and must end up with the very same match,
// also when one of them drops out, comes back, or goes astray.
import { describe, it, expect } from 'vitest';
import { createRoom } from '../server/referee.js';
import { createSim, step, fingerprint } from '../src/sim/sim.js';
import { REALMS } from '../src/sim/data.js';

function party(n, set = {}) {
  let t = 1000; const room = createRoom({ realms: Object.keys(REALMS), now: () => t }), boxes = [];
  const device = (key) => { const d = { key, room: null, S: null, turns: [], next: 0, id: null, seat: -1, opened: 0, heard: [], play(max = 1e9) { while (d.turns.length && max--) { step(d.S, d.turns.shift()); step(d.S, []); if (d.S.tick % 200 === 0) room.hear(d.pid, { t: 'sum', tick: d.S.tick, h: fingerprint(d.S) }); } }, hear(m) { if (m.t === 'room') d.room = m; else if (m.t === 'go') { const log = new Map(m.log); if (!(m.id === d.id && m.from === d.next)) { d.id = m.id; d.S = createSim(m.setup); d.turns = []; d.opened++; } for (let i = m.from; i < m.turn; i++) d.turns.push(log.get(i) || []); d.next = m.turn; d.seat = m.seat; } else if (m.t === 'turn') { expect(m.n).toBe(d.next); d.turns.push(m.c || []); d.next++; } else d.heard.push(m); }, join() { d.send = (m) => d.hear(structuredClone(m)); d.pid = room.join({ key, name: key, realm: 'aldermark', have: d.id ? d.next : -1, id: d.id, send: d.send }); }, drop() { room.leave(d.pid, d.send); } }; d.join(); boxes.push(d); return d; };
  const all = Array.from({ length: n }, (_, i) => device('friend-' + i)); room.hear(all[0].pid, { t: 'set', set: { seed: 77, ...set } });
  return { room, all, device, run(ms, each = () => {}) { for (let i = 0; i < ms; i += 50) { t += 50; room.beat(); each(i); } }, start() { room.hear(all[0].pid, { t: 'start' }); room.close(); t += 2500; } };
}
const orders = (p, d) => { if (!d.S) return; const us = d.S.ents.filter((e) => e.p === d.seat && e.unit).map((e) => e.id); if (us.length) p.room.hear(d.pid, { t: 'cmd', c: { k: 'go', ids: us.slice(0, 3), x: 20 + (d.S.tick * 7 + d.seat * 13) % 40, y: 20 + (d.S.tick * 11) % 40, p: 5 } }); };

describe('the party', () => {
  it('seats people, lets only the host set the land, and guards against pretending', () => {
    const p = party(3), [a, b, c] = p.all; expect(a.room.boss).toBe(true); expect(b.room.boss).toBe(false); expect(b.room.seats.map((s) => s.me)).toEqual([false, true, false]); expect(new Set(a.room.seats.map((s) => s.team)).size).toBe(3);
    p.room.hear(b.pid, { t: 'set', set: { seed: 5 } }); expect(a.room.seed).toBe(77); p.room.hear(b.pid, { t: 'seat', pid: a.pid, set: { realm: 'vessany' } }); expect(a.room.seats[0].realm).toBe('aldermark'); p.room.hear(b.pid, { t: 'seat', set: { realm: 'vessany', team: 0, name: '<b>Bo</b>' } }); expect(a.room.seats[1]).toMatchObject({ realm: 'vessany', team: 0, name: 'bBo/b' });
    p.room.hear(a.pid, { t: 'add', ai: 'hard' }); expect(c.room.seats.length).toBe(4); c.drop(); expect(a.room.seats.length).toBe(3); p.room.hear(b.pid, { t: 'say', text: 'psst', to: 'team' }); expect(a.heard.at(-1)).toMatchObject({ text: 'psst', side: true });
  });
  it('tells two friends with the same name apart', () => {
    const p = party(3), [a, b, c] = p.all; for (const d of p.all) p.room.hear(d.pid, { t: 'seat', set: { name: 'Wenna' } }); expect(a.room.seats.map((s) => s.name)).toEqual(['Wenna', 'Wenna 2', 'Wenna 3']); p.room.hear(b.pid, { t: 'seat', set: { name: 'wenna' } }); expect(c.room.seats[1].name).toBe('wenna 2'); p.room.hear(b.pid, { t: 'seat', set: { name: 'Osric' } }); expect(c.room.seats[1].name).toBe('Osric');
  });
  it('gives every device the same match, with orders, a pause and a computer player', () => {
    const p = party(3), [a, b, c] = p.all; p.room.hear(a.pid, { t: 'add', ai: 'normal' }); p.start(); expect(a.S && b.S && c.S).toBeTruthy(); p.run(40000, (i) => { if (i % 700 === 0) for (const d of p.all) orders(p, d); a.play(); if (i % 300 === 0) b.play(); if (i % 5000 === 0) c.play(); });
    p.room.hear(b.pid, { t: 'still', on: true }); const n = a.next; p.run(3000); expect(a.next).toBe(n); p.room.hear(c.pid, { t: 'still', on: false }); p.run(3000); for (const d of p.all) d.play(); expect(a.S.tick).toBeGreaterThan(800); expect(b.S.tick).toBe(a.S.tick); expect(fingerprint(b.S)).toBe(fingerprint(a.S)); expect(fingerprint(c.S)).toBe(fingerprint(a.S)); expect(p.room.room.match.odd).toBe(0);
    for (const [, list] of p.room.room.match.log) for (const o of list) expect(o.p).toBeLessThan(3);
  });
  it('keeps the seat of somebody who drops out, and brings them back to the same match', () => {
    const p = party(2), [a, b] = p.all; p.start(); p.run(6000); a.play(); b.play(); b.drop(); p.run(8000); b.join(); expect(b.opened).toBe(1); b.play(); a.play(); expect(fingerprint(b.S)).toBe(fingerprint(a.S)); expect(a.S.players[1].ai).toBeFalsy();
    b.drop(); p.run(26000); a.play(); expect(a.S.players[1].ai).toBe('normal'); b.id = null; b.next = 0; b.join(); expect(b.opened).toBe(2); p.run(1000); a.play(); b.play(); expect(a.S.players[1].ai).toBeFalsy(); expect(fingerprint(b.S)).toBe(fingerprint(a.S));
  });
  it('stays the same with flying towns, blast doors and missiles, also for somebody who comes back in the middle of it', () => {
    const p = party(3, { age: 8, cheats: true }), [a, b, c] = p.all; ['vessany', 'hallin', 'korrund'].forEach((realm, i) => p.room.hear(p.all[i].pid, { t: 'seat', set: { realm } })); p.start(); const say = (d, o) => p.room.hear(d.pid, { t: 'cmd', c: o }), play = () => { for (const d of p.all) if (d.S) d.play(); };
    p.run(2000); play(); const at = (d) => d.S.ents.find((e) => e.p === d.seat && e.type === 'hall'), h = at(a); say(a, { k: 'cheat', what: 'house', type: 'missiles', x: h.tx + 5, y: h.ty + 5 }); p.run(500); say(a, { k: 'cheat', what: 'nuke' }); say(c, { k: 'hide', all: true, on: true }); p.run(5000); play(); expect(c.S.ents.find((e) => e.p === 2 && e.type === 'hall').hid).toBe(2);
    const base = a.S.ents.find((e) => e.type === 'missiles' && e.p === 0), foe = at(c); expect(base.armed).toBe('fm'); say(a, { k: 'launch', ids: [base.id], x: foe.x, y: foe.y }); say(a, { k: 'fly', ids: [h.id], x: h.x + 9, y: h.y + 3 }); say(b, { k: 'govern', line: 'fm' }); p.run(2500); play(); expect([a.S.nukes.length, a.S.defcon > 0, at(a).sky, at(c).hid]).toEqual([1, true, 2, 3]);
    b.drop(); b.id = null; b.next = 0; p.run(1000); b.join(); expect(b.opened).toBe(2); p.run(30000, () => play()); play(); expect(a.S.nukes).toHaveLength(0); expect(at(a).sky).toBe(0); expect(b.S.tick).toBe(a.S.tick); expect(fingerprint(b.S)).toBe(fingerprint(a.S)); expect(fingerprint(c.S)).toBe(fingerprint(a.S)); expect(p.room.room.match.odd).toBe(0);
  });
  it('sets a device right that has gone astray', () => {
    const p = party(3), [a, b, c] = p.all; p.start(); p.run(5000); for (const d of p.all) d.play(); c.S.players[0].res[0] += 7; p.run(16000, () => { for (const d of p.all) d.play(); }); expect(c.opened).toBe(2); expect(a.opened + b.opened).toBe(2); for (const d of p.all) d.play(); expect(fingerprint(c.S)).toBe(fingerprint(a.S));
  });
  it('goes back to the table when the match is over', () => {
    const p = party(2), [a, b] = p.all; p.start(); p.run(1000); p.room.hear(a.pid, { t: 'over' }); expect(a.room.playing).toBe(true); p.room.hear(b.pid, { t: 'over' }); expect(a.room.playing).toBe(false); p.start(); expect(a.opened).toBe(2);
  });
});
