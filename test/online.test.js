// Friends on the internet: browsers find each other at the meeting place, one of them keeps the table, and the match goes on when that one leaves.
// Here all lines take the long way round, through the meeting place; the direct way needs real browsers.
import { describe, it, expect, afterAll } from 'vitest';
import { createMeet, memoryKv, tidy } from '../server/meet.js'; import { makeHandler } from '../server/aws/index.mjs'; import { goOnline } from '../src/net/online.js';
import { createSim, step, fingerprint } from '../src/sim/sim.js'; import { unpack, open as unpress } from '../src/net/snap.js'; import { REALMS } from '../src/sim/data.js';
globalThis.document ??= { hidden: false, addEventListener() {}, removeEventListener() {} };
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), until = async (f, ms = 9000) => { for (const t = Date.now(); Date.now() - t < ms; await wait(25)) if (f()) return true; return false; }, open = [];
afterAll(() => { for (const d of open.splice(0)) d.stop?.(); });

/** A meeting place with sockets that can be cut: then nobody hears anything any more, and nobody is told. */
function hall(wild = false) {      // wild: as in the cloud, where every message takes its own time and may overtake another
  const lag = () => (wild ? 5 + Math.random() * 110 : 2), socks = new Map(); let n = 0; const meet = createMeet({ kv: memoryKv(), send: async (id, m) => { const s = socks.get(id); if (!s) return false; if (!s.dead) { const data = JSON.stringify(m); setTimeout(() => s.onmessage?.({ data }), lag()); } return true; } });
  return { meet, socks, socket(d) { return () => { const id = 'socket-' + ++n, s = { id, readyState: 0, dead: d.dark, send(t) { if (s.dead) return; if (wild) setTimeout(() => meet.hear(id, JSON.parse(t)), lag()); else s.chain = s.chain.then(() => meet.hear(id, JSON.parse(t))); }, chain: Promise.resolve(), close() { if (s.readyState === 3) return; s.readyState = 3; if (!s.dead) { s.chain = s.chain.then(() => { socks.delete(id); return meet.drop(id); }); } setTimeout(() => s.onclose?.(), 1); } }; d.sock = s; if (d.dark) { setTimeout(() => { s.readyState = 3; s.onclose?.(); }, 5); return s; } socks.set(id, s); setTimeout(() => { s.readyState = 1; s.onopen?.(); }, 1); return s; }; } };
}
/** One friend with a device that plays whatever turns come. */
async function friend(h, name, code = '', more = {}) {
  const d = { name, room: null, S: null, seat: -1, opened: 0, why: '', dark: false, prints: new Map() }; open.push(d); d.net = await goOnline({ who: { key: 'key-of-' + name, name, realm: 'aldermark' }, code, realms: Object.keys(REALMS), force: 'relay', patience: 700, quiet: 6500, url: 'x', socket: h.socket(d), rules: 'one', ...more });
  Object.assign(d.net.on, { room(m) { d.room = m; for (const s of m.seats) { s.seal = s.mark = ''; s.who = null; } /* the menus write into this, and it must not matter */ }, full(m) { d.why = m.why; }, bye(m) { d.why = m.why || 'bye'; }, async go(m) { d.opened++; d.seat = m.seat; d.snap = !!m.snap; d.S = null; const S = m.snap ? unpack(await unpress(m.snap), m.setup) : createSim(m.setup); d.prints.clear(); d.S = S; } }); const t = setInterval(() => { for (let c; d.S && (c = d.net.link.next()); ) { for (const q of c) if (q.k === 'look' && q.by === d.seat) d.net.link.look(d.S); step(d.S, c); step(d.S, []); if (d.S.tick % 10 === 0) d.prints.set(d.S.tick, fingerprint(d.S)); if (d.S.tick % 200 === 0) d.net.link.check(d.S.tick, fingerprint(d.S)); } }, 20); d.stop = () => { clearInterval(t); d.net.close(); };
  d.cut = () => { d.dark = true; d.sock.dead = true; }; d.heal = () => { d.dark = false; const s = d.sock; h.socks.delete(s.id); s.readyState = 3; h.meet.drop(s.id); s.onclose?.(); }; d.order = (k = 0) => { const u = d.S.ents.filter((e) => e.p === d.seat && e.unit).map((e) => e.id); d.net.link.send({ k: 'go', ids: u.slice(0, 3), x: 22 + k * 5, y: 30 + d.seat * 7 }); }; d.net.open(); await until(() => d.room || d.why); return d;
}
/** Everybody has played on past this moment, and everything that any two of them have both seen was the very same. Answers with what differs. */
const level = async (list) => { const goal = Math.ceil(Math.max(...list.map((d) => d.S.tick)) / 10) * 10 + 10; if (!(await until(() => list.every((d) => d.prints.has(goal)), 12000))) return 'somebody hangs: ' + list.map((d) => `${d.name} ${d.S.tick}/${goal}, ${d.net.way()}, ${d.net.link.behind()} waiting`).join('; '); for (const t of [...list[0].prints.keys()].sort((a, b) => a - b)) for (const d of list) if (d.prints.has(t) && d.prints.get(t) !== list[0].prints.get(t)) return `${d.name} differs from ${list[0].name} since ${t}`; return 'same'; };
async function table(n, wild = false, more = {}) { const h = hall(wild), a = await friend(h, 'Ada', '', more), rest = []; for (const k of ['Bo', 'Cy', 'Dot'].slice(0, n - 1)) rest.push(await friend(h, k, a.net.table.code)); const all = [a, ...rest]; expect(await until(() => all.every((d) => d.room.seats.length === n))).toBe(true); return { h, a, all, rest }; }

describe.concurrent('friends on the internet', () => {
  it('meet at a table with a code, talk, and play the same match', async () => {
    const { a, all, rest: [b, c] } = await table(3); expect(a.net.table).toMatchObject({ host: true }); expect(b.net.table).toMatchObject({ host: false, code: a.net.table.code }); expect(a.room.boss).toBe(true); const lines = []; c.net.on.say = (m) => lines.push(m.text); b.net.send({ t: 'say', text: 'hello', to: 'all' }); expect(await until(() => lines[0] === 'hello')).toBe(true);
    const heard = []; b.net.on.vox = (m) => heard.push(m.d.n); c.net.send({ t: 'vox', to: [b.room.seats[1].pid], d: { n: 7, a: 'x'.repeat(3200) } }); expect(await until(() => heard[0] === 7)).toBe(true);      // a piece of somebody's voice
    a.net.send({ t: 'start' }); expect(await until(() => all.every((d) => d.S))).toBe(true); await until(() => a.S.tick > 40); all.forEach((d, i) => d.order(i)); await until(() => a.S.tick > 80); expect(await level(all)).toBe('same'); expect(all.map((d) => d.opened)).toEqual([1, 1, 1]);
  }, 20000);
  it('keep playing when the host leaves: somebody else takes the table over', async () => {
    const { h, a, all, rest } = await table(3), [b, c] = rest; a.net.send({ t: 'start' }); await until(() => all.every((d) => d.S?.tick > 20)); b.order(1); await wait(300); a.stop(); const t = b.S.tick; expect(await until(() => b.S.tick > t + 60 && c.S.tick > t + 60, 14000)).toBe(true);
    expect([b, c].filter((d) => d.net.table.host)).toHaveLength(1); b.order(2); c.order(3); await wait(900); expect(await level(rest)).toBe('same'); expect([b.opened, c.opened]).toEqual([1, 1]); expect(b.room.seats[0]).toMatchObject({ name: 'Ada', away: true });
    const again = await friend(h, 'Ada', b.net.table.code), stranger = await friend(h, 'Eve', b.net.table.code); expect(again.seat).toBe(0); expect(stranger.why).toMatch(/being played/); await until(() => Math.abs(again.S.tick - b.S.tick) < 6); expect(await level([again, b, c])).toBe('same');      // the page loaded again: a new line, the same friend
  }, 30000);
  it('stay together when messages overtake each other, also while the table changes hands', async () => {
    const { a, all, rest } = await table(4, true); a.net.send({ t: 'start' }); await until(() => all.every((d) => d.S?.tick > 30)); all.forEach((d, i) => d.order(i)); await until(() => a.S.tick > 70); expect(await level(all)).toBe('same'); a.stop(); const t = rest[0].S.tick; expect(await until(() => rest.every((d) => d.S.tick > t + 40), 14000)).toBe(true);
    rest.forEach((d, i) => d.order(i + 2)); await wait(600); expect(await level(rest)).toBe('same'); expect(rest.map((d) => d.opened)).toEqual([1, 1, 1]);
  }, 45000);
  it('bring a host back who was cut off, as a guest of the table that went on without them', async () => {
    const { a, all, rest } = await table(3), [b, c] = rest; a.net.send({ t: 'start' }); await until(() => all.every((d) => d.S?.tick > 20)); a.cut(); const t = b.S.tick; a.order(4); expect(await until(() => [b, c].some((d) => d.net.table.host) && b.S.tick > t + 40 && c.S.tick > t + 40, 26000)).toBe(true);
    b.order(2); a.heal(); expect(await until(() => !a.net.table.host && a.opened === 2, 12000)).toBe(true); await until(() => Math.abs(a.S.tick - b.S.tick) < 6, 9000); expect(await level(all)).toBe('same'); expect(b.room.seats[0].away).toBe(false);
  }, 60000);
  it('let somebody with the code watch, from the first turn or in the middle, and give no orders', async () => {
    const { h, a, all, rest: [b] } = await table(2, false, { soon: 50 }), code = a.net.table.code, w = await friend(h, 'Wim', code, { watch: true }); expect(w.net.watching).toBe(true); expect(await until(() => a.room.watchers.length === 1)).toBe(true); expect(a.room.seats).toHaveLength(2); a.net.send({ t: 'start' }); expect(await until(() => [...all, w].every((d) => d.S))).toBe(true); expect(w.seat).toBe(-1);
    w.net.link.send({ k: 'resign', p: 0 }); w.net.link.send({ k: 'cheat', what: 'win' }); all.forEach((d, i) => d.order(i)); await until(() => a.S.tick > 130); expect(a.S.players.every((p) => p.alive)).toBe(true); const v = await friend(h, 'Vic', code, { watch: true }); expect(await until(() => v.S, 12000)).toBe(true); expect(v.snap).toBe(true); expect(v.S.tick).toBeGreaterThan(100); b.order(3); await wait(600); expect(await level([a, b, w, v])).toBe('same');
    const got = []; v.net.on.vox = (m) => got.push(m.d.n); b.net.send({ t: 'vox', to: [v.room.watchers[1].pid], d: { n: 1 } }); b.net.send({ t: 'hear', pid: v.room.watchers[1].pid, on: true }); await until(() => v.room.watchers[1].heard); b.net.send({ t: 'vox', to: [v.room.watchers[1].pid], d: { n: 2 } }); expect(await until(() => got.length)).toBe(true); expect(got).toEqual([2]);
    a.stop(); const t = b.S.tick; expect(await until(() => b.net.table.host && b.S.tick > t + 40 && v.S.tick > t + 40 && w.S.tick > t + 40, 20000)).toBe(true); expect(await level([b, w, v])).toBe('same'); expect(w.net.table.host || v.net.table.host).toBe(false); expect(b.room.watchers.map((x) => [x.name, x.heard])).toEqual([['Wim', false], ['Vic', true]]); expect([w.opened, v.opened]).toEqual([1, 1]);
  }, 90000);
  it('tell a spectator when everybody has gone', async () => {
    const h = hall(), a = await friend(h, 'Ada'), w = await friend(h, 'Wim', a.net.table.code, { watch: true, forsaken: 1500 }); expect(await until(() => a.room.watchers.length === 1)).toBe(true); a.stop(); expect(await until(() => w.why, 12000)).toBe(true); expect(w.why).toMatch(/closed/); expect(w.net.table.host).toBe(false);
  }, 20000);
  it('say clearly when there is no such table, or the friend has another version', async () => {
    const h = hall(); await expect(friend(h, 'Eve', 'BCDFG')).rejects.toMatchObject({ why: 'none' }); const a = await friend(h, 'Ada'), b = await friend(h, 'Bo', a.net.table.code.toLowerCase(), { rules: 'two' }); expect(b.why).toMatch(/different versions/); expect(a.room.seats).toHaveLength(1);
  });
  it('wait for a host who only looks away, and hand the empty table on when they are really gone', async () => {
    const { h, a, rest: [b] } = await table(2); a.sock.close(); await wait(100); expect(await until(() => a.net.table.host && a.sock.readyState === 1)).toBe(true); await wait(600); expect(b.room.seats).toHaveLength(2); expect(b.net.table.host).toBe(false);
    a.stop(); expect(await until(() => b.net.table.host && b.room.boss, 8000)).toBe(true); const c = await friend(h, 'Cy', b.net.table.code); expect(c.room.seats.map((s) => s.name)).toContain('Bo');
  }, 20000);
});

describe('the meeting place on AWS', () => {
  it('lets only our own sites in, and keeps its rows whole when two copies write at once', async () => {
    const kv = memoryKv(), sent = [], h = makeHandler({ kv, origins: ['https://good.example'], post: async (id, t) => { if (id === 'dead') throw Object.assign(new Error('gone'), { statusCode: 410 }); sent.push([id, JSON.parse(t)]); } }), call = (routeKey, connectionId, body, Origin = 'https://good.example') => h({ requestContext: { routeKey, connectionId }, headers: { Origin }, body: body && JSON.stringify(body) });
    expect((await call('$connect', 'a', null, 'https://bad.example')).statusCode).toBe(403); expect((await call('$connect', 'a')).statusCode).toBe(200); await call('$default', 'a', { t: 'open', key: 'long-enough' }); const { code } = sent[0][1]; expect(tidy(code)).toBe(code);
    await Promise.all(['b', 'c', 'd', 'e', 'f'].map((id) => call('$default', id, { t: 'join', key: 'long-enough-' + id, code }))); expect((await kv.get('T', code)).data.guests.sort()).toEqual(['b', 'c', 'd', 'e', 'f']); await call('$default', 'b', { t: 'to', to: 'dead', d: { k: 'x' } }); expect(sent.at(-1)).toEqual(['b', { t: 'gone', id: 'dead' }]);
    await call('$disconnect', 'a'); expect(sent.filter(([, m]) => m.t === 'nohost')).toHaveLength(5); await Promise.all(['b', 'c', 'd'].map((id) => call('$default', id, { t: 'take', key: 'long-enough-' + id, code }))); const t = (await kv.get('T', code)).data; expect(['b', 'c', 'd']).toContain(t.host); expect(t.guests).toHaveLength(4); expect((await call('$default', 'b', null)).statusCode).toBe(400);
  });
});
