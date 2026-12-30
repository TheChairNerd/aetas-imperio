// A new version while the game is open: noticed, loaded at a good moment, never twice for nothing; and a table that meets again afterwards, with its seats and settings.
import { describe, it, expect } from 'vitest';
import { createFresh } from '../src/fresh.js';
import { createRoom } from '../server/referee.js';
import { goOnline } from '../src/net/online.js';
import { createMeet, memoryKv } from '../server/meet.js';

globalThis.document ??= { hidden: false, addEventListener() {}, removeEventListener() {} };
const shelf = () => { const m = new Map(); return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => { m.set(k, v); }, removeItem: (k) => { m.delete(k); } }; }, wait = (ms) => new Promise((r) => setTimeout(r, ms)), until = async (f, ms = 9000) => { for (const t = Date.now(); Date.now() - t < ms; await wait(15)) if (f()) return true; return false; };
const page = (build, over = {}) => { const d = { up: build, loads: 0, notes: [], place: { page: 'title' }, t: 1e6, store: shelf(), ...over }; d.open = (b) => (d.f = createFresh({ build: b, get: async () => { if (d.up === null) throw new Error('offline'); return { v: d.up, rules: d.laws }; }, rules: 'law-1', store: d.store, reload: () => d.loads++, free: (q) => { d.told = q; return typeof d.place === 'function' ? d.place(q) : d.place; }, note: (v) => d.notes.push(v), now: () => d.t, pause: 0 })); d.open(build); return d; };

describe('a new version of the game', () => {
  it('loads by itself in the menus, and the page comes back to where it was', async () => {
    const d = page('version-1'); await d.f.look(); await wait(5); expect(d.loads).toBe(0); d.t += 9000; d.up = 'version-2'; d.place = { page: 'solo' }; await d.f.look(); await wait(5); expect(d.loads).toBe(1); expect(d.f.going).toBe(true); d.f.beat(); await wait(5); expect(d.loads).toBe(1);
    d.t += 4000; d.open('version-2'); expect(d.f.taken()).toEqual({ page: 'solo' }); expect(d.f.taken()).toBe(null); await d.f.look(); await wait(5); expect(d.loads).toBe(1); expect(d.f.waits).toBe(false);
  });
  it('waits while somebody plays, says so once, and loads when the match is over', async () => {
    const d = page('version-1', { place: null, up: 'version-2' }); await d.f.look(); d.f.beat(); d.f.beat(); await wait(5); expect(d.loads).toBe(0); expect(d.notes).toEqual(['version-2']); expect(d.f.waits).toBe(true); d.place = { page: 'title' }; d.f.beat(); await wait(5); expect(d.loads).toBe(1);
  });
  it('knows how long it has been waiting and whether the rules are the same, so that no page can put it off for ever', async () => {
    const d = page('version-1', { place: ({ waited, same }) => (same || waited >= 15000 ? { page: 'title' } : null) }); d.up = 'version-2'; d.laws = 'law-2'; await d.f.look(); expect(d.told).toEqual({ waited: 0, same: false }); d.t += 9000; d.f.beat(); await wait(5); expect(d.loads).toBe(0); d.t += 6000; d.f.beat(); await wait(5); expect(d.told.waited).toBe(15000); expect(d.loads).toBe(1);
    const e = page('version-1', { place: ({ same }) => (same ? { page: 'table', watch: true } : null) }); e.up = 'version-2'; e.laws = 'law-1'; await e.f.look(); await wait(5); expect(e.loads).toBe(1);
  });
  it('does not load again and again when the new page is not there yet, and forgives a lost connection', async () => {
    const d = page('version-1', { up: 'version-2' }); await d.f.look(); await wait(5); expect(d.loads).toBe(1); for (let i = 0; i < 5; i++) { d.t += 10000; d.open('version-1'); await d.f.look(); d.f.beat(); await wait(5); } expect(d.loads).toBe(1); d.t += 6 * 60000; d.f.beat(); await wait(5); expect(d.loads).toBe(2);
    const e = page('version-1', { up: null }); await e.f.look(); e.t += 9000; e.up = '<html>'; await e.f.look(); await wait(5); expect(e.loads).toBe(0); const off = page(''); off.up = 'version-2'; await off.f.look(); await wait(5); expect(off.loads).toBe(0);
  });
});

describe('a table that changes to the new version', () => {
  it('the word goes round only between two matches, and codes are allowed while the game is tried out', () => {
    let t = 1000; const room = createRoom({ realms: ['aldermark'], now: () => t }), got = [[], []], pid = got.map((g, i) => room.join({ key: 'player-key-' + i, name: 'P' + i, send: (m) => g.push(m) })), count = () => got.map((g) => g.filter((m) => m.t === 'fresh').length); expect(room.room.cheats).toBe(true);
    room.hear(pid[1], { t: 'fresh' }); room.hear(pid[0], { t: 'fresh' }); expect(count()).toEqual([1, 1]); t += 5000; room.hear(pid[0], { t: 'start' }); room.close(); t += 3000; room.hear(pid[0], { t: 'fresh' }); expect(count()).toEqual([1, 1]);
  });
  it('meets again with the same code, host, seats and settings, whoever comes first', async () => {
    const socks = new Map(); let n = 0; const meet = createMeet({ kv: memoryKv(), send: async (id, m) => { const s = socks.get(id); if (!s) return false; setTimeout(() => s.onmessage?.({ data: JSON.stringify(m) }), 1); return true; } }), socket = () => { const id = 's' + ++n, s = { readyState: 0, line: Promise.resolve(), send(d) { s.line = s.line.then(() => meet.hear(id, JSON.parse(d))); }, close() { if (s.readyState === 3) return; s.readyState = 3; s.line = s.line.then(() => { socks.delete(id); return meet.drop(id); }); s.onclose?.(); } }; socks.set(id, s); setTimeout(() => { s.readyState = 1; s.onopen?.(); }, 2); return s; };
    const sit = async (name, more = {}) => { const d = { name, fulls: [] }; d.net = await goOnline({ who: { key: 'secret-key-of-' + name, name, realm: 'aldermark' }, realms: ['aldermark', 'vessany'], url: 'x', socket, force: 'relay', rules: 'old', ...more }); Object.assign(d.net.on, { room: (r) => { d.room = r; }, full: (m) => d.fulls.push(m), fresh: () => { d.word = true; } }); d.net.open(); return d; };
    const a = await sit('Ada'), code = a.net.table.code; await until(() => a.room); const b = await sit('Bo', { code }), c = await sit('Cy', { code }); await until(() => a.room.seats.length === 3 && b.room && c.room); a.net.send({ t: 'add' }); a.net.send({ t: 'set', set: { map: 'twinisles', spots: 'random', age: 3 } }); b.net.send({ t: 'seat', set: { realm: 'vessany', team: 0 } }); await until(() => c.room.map === 'twinisles' && c.room.seats[1].realm === 'vessany' && c.room.seats.length === 4);
    b.net.send({ t: 'fresh' }); expect(await until(() => a.word && b.word && c.word)).toBe(true); const pack = (d) => ({ host: d.net.table.host, story: { ...d.net.story(), match: null, patience: 9000 }, calm: 9000, code }), back = [a, b, c].map(pack), was = b.room.seats.map((s) => [s.name, s.realm, s.team, !!s.ai].join()); for (const d of [a, b, c]) { d.net.table.calm = performance.now() + 9000; d.net.close(); } await wait(300);
    const b2 = await sit('Bo', { ...back[1], rules: 'new' }); await wait(500); expect(b2.net.table.host).toBe(false); const a2 = await sit('Ada', { ...back[0], rules: 'new' }); expect(a2.net.table).toMatchObject({ code, host: true }); const old = await sit('Eve', { code }); expect(await until(() => old.fulls.length)).toBe(true); expect(old.fulls[0].old).toBe(true); const c2 = await sit('Cy', { ...back[2], rules: 'new' });
    expect(await until(() => [a2, b2, c2].every((d) => d.room && d.room.seats.length === 4 && d.room.seats.every((s) => !s.away)))).toBe(true); expect(c2.room).toMatchObject({ map: 'twinisles', spots: 'random', age: 3 }); expect(c2.room.seats.map((s) => [s.name, s.realm, s.team, !!s.ai].join())).toEqual(was); expect(c2.room.seats.map((s) => s.me)).toEqual(was.map((w) => w.startsWith('Cy'))); expect(a2.room.boss).toBe(true); for (const d of [a2, b2, c2, old]) d.net.close();
  }, 30000);
});
