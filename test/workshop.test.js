// The rules workshop: what it is made of, what it writes, what a link carries, what the manual says, what programs can do with it, and tables that play by it.
import { describe, it, expect } from 'vitest'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { createInterface } from 'node:readline';
import { read, MEASURES, TRIGGERS, ACTIONS, AIMS, USUAL, LOOKS, KEYS, GROUPS } from '../src/sim/own.js'; import { createSim, step, fingerprint } from '../src/sim/sim.js'; import { REALMS } from '../src/sim/data.js'; import { createRoom } from '../server/referee.js';
import { PIECES, blank } from '../src/rules/pieces.js'; import { pack, unpack } from '../src/rules/pack.js'; import { inspect } from '../src/rules/trial.js'; import { tell } from '../src/rules/tell.js'; import { manual, ids } from '../src/rules/manual.js'; import { goalsOf } from '../src/sim/drive.js';

const FOLDER = new URL('../rules/types/', import.meta.url), types = fs.readdirSync(FOLDER).map((f) => JSON.parse(fs.readFileSync(new URL(f, FOLDER), 'utf8'))), bad = (d) => read(d).faults.filter((f) => f.bad), flat = (v) => JSON.stringify(v);

describe('what the workshop is made of', () => {
  it('every ready piece fits into an empty type, once and twice, and beside all the others', () => {
    const every = blank('all'); for (const p of PIECES) { const d = blank('one'); p.make(d); expect([p.id, bad(d)]).toEqual([p.id, []]); p.make(d); expect([p.id, 'twice', bad(d)]).toEqual([p.id, 'twice', []]); p.make(every); }
    expect(bad(every)).toEqual([]); const S = createSim({ seed: 3, map: 'openmarch', own: read(every).doc, players: [{ ai: 'normal' }, { ai: 'normal' }] }); for (let i = 0; i < 400; i++) step(S, []); expect(S.tick).toBe(400);
  });
  it('every type can be read aloud in both languages, without a hole in the text', () => { for (const t of types) for (const l of ['en', 'es']) { const { doc } = read(t), all = tell(doc, l, (s) => s, goalsOf(doc)); expect(all.length).toBeGreaterThan(3); for (const p of all) for (const line of p.lines) expect([t.id, l, line, /undefined|null|NaN|\[object|\{\w*\}/.test(line)]).toEqual([t.id, l, line, false]); } });
  it('the examples have nothing wrong with them, and texts in both languages', () => { for (const t of types) expect([t.id, inspect(t).list.filter((e) => e.ok !== 'good')]).toEqual([t.id, []]); });
});

describe('a link', () => {
  it('carries every example whole, in few letters, and survives being pasted with spaces around it', async () => { for (const t of types) { const p = await pack(t); expect(p.length).toBeLessThan(2500); expect(/^[zj][\w-]+$/.test(p)).toBe(true); expect(await unpack(` ${p}\n`)).toEqual(t); } });
  it('that is broken, cut or no type gives nothing', async () => { const p = await pack(types[0]); for (const t of ['', 'z', 'hello', p.slice(0, 60), 'j' + btoa('[1]'), 'j' + btoa('"x"'), p.replace(/^z/, 'q'), null]) expect(await unpack(t)).toBe(null); });
  it('cannot unpack into something huge', async () => { const p = await pack({ x: 'a'.repeat(3e6) }); expect(p.length).toBeLessThan(10000); expect(await unpack(p)).toBe(null); });
});

describe('the manual', () => {
  const text = manual();
  it('on disk is the one the game writes', () => { expect(fs.readFileSync(new URL('../rules/MANUAL.md', import.meta.url), 'utf8').replaceAll('\r\n', '\n')).toBe(text); });
  it('names every measure, trigger, action, aim, look, quality and group', () => { for (const [what, l] of Object.entries({ MEASURES, TRIGGERS, ACTIONS, AIMS, LOOKS, KEYS, GROUPS, USUAL })) for (const k of Array.isArray(l) ? l : Object.keys(l)) expect([what, k, text.includes('`' + k + '`') || text.includes(`"${k}"`)]).toEqual([what, k, true]); });
  it('has only examples that can be read', () => { const l = [...text.matchAll(/^```\w*\n([\s\S]*?)^```$/gm)].map((m) => m[1]).filter((t) => t.startsWith('{')); expect(l.length).toBeGreaterThan(2); for (const t of l) { let d = null; try { d = JSON.parse(t); } catch { /* said below */ } expect([t.slice(0, 80), !!d]).toEqual([t.slice(0, 80), true]); if (d.v) expect([d.id, bad(d)]).toEqual([d.id, []]); } });
  it('short leaves the tables out, and every table can be asked for alone', () => { expect(manual({ short: true }).length).toBeLessThan(text.length * 0.7); for (const k of ['groups', 'units', 'buildings', 'studies']) expect(ids(k)).toContain('| Id |'); expect(ids('units')).toContain('`warden`'); });
});

describe('the server for programs', () => {
  const box = fs.mkdtempSync(path.join(os.tmpdir(), 'aetas-types-'));
  function open() { const p = spawn(process.execPath, ['rules/mcp.mjs'], { cwd: new URL('..', import.meta.url), stdio: ['pipe', 'pipe', 'ignore'], env: { ...process.env, AETAS_TYPES: box, AETAS_RULES: 'https://example.org/game/rules/' } }), wait = new Map(), notes = []; let n = 0; createInterface({ input: p.stdout }).on('line', (l) => { const m = JSON.parse(l); if (m.method) notes.push(m); else wait.get(m.id)?.(m); }); const ask = (method, params) => new Promise((y) => { const id = ++n; wait.set(id, y); p.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n'); }), tool = async (name, args = {}) => { const r = (await ask('tools/call', { name, arguments: args, _meta: { progressToken: 'x' } })).result; return { bad: !!r.isError, text: r.content[0].text, data: r.structuredContent }; }; return { ask, tool, notes, async end() { p.stdin.end(); await new Promise((y) => p.on('exit', y)); } }; }
  it('goes the whole way from the manual to a link, and refuses what is wrong', async () => {
    const m = open(); try {
      expect((await m.ask('tools/list')).error.code).toBe(-32600); expect((await m.ask('initialize', { protocolVersion: '2025-06-18' })).result).toMatchObject({ protocolVersion: '2025-06-18', serverInfo: { name: 'aetas-rules' } }); const names = (await m.ask('tools/list')).result.tools.map((t) => t.name); for (const w of [...manual().matchAll(/tool `(\w+)`/g)].map((q) => q[1])) expect(names).toContain(w); for (const w of ['check_type', 'explain_type', 'list_ids']) expect(names).toContain(w);
      expect((await m.tool('read_manual')).text).toContain('how to make a game type'); expect((await m.tool('list_types')).data.types.length).toBe(types.length); const d = (await m.tool('get_type', { id: 'headhunters' })).data.type; d.id = 'my-heads'; expect((await m.tool('explain_type', { type: d, language: 'es' })).text).toContain('Cómo se gana');
      let r = await m.tool('check_type', { type: { ...d, rules: [{ on: 'never', do: [] }] } }); expect(r.data.ok).toBe(false); expect(r.text).toContain('rules[0]'); r = await m.tool('check_type', { type: d }); expect(r.data.ok).toBe(true); expect(r.text).toContain('Match 3'); expect(m.notes.length).toBeGreaterThan(3);
      r = await m.tool('save_type', { type: { ...d, id: 'headhunters' } }); expect(r.bad).toBe(true); r = await m.tool('save_type', { type: d }); expect(r.bad).toBe(false); expect(bad(JSON.parse(fs.readFileSync(path.join(box, 'my-heads.json'), 'utf8')))).toEqual([]); expect((await m.tool('save_type', { type: d })).bad).toBe(true); expect((await m.tool('save_type', { type: d, replace: true })).bad).toBe(false);
      r = await m.tool('share_type', { type: 'my-heads' }); expect(r.data.link).toMatch(/^https:\/\/example\.org\/game\/rules\/#t=[zj]/); expect((await unpack(r.data.link.split('#t=')[1])).id).toBe('my-heads'); expect((await m.tool('explain_type', { type: r.data.link })).bad).toBe(false);
      for (const id of ['../../package', 'C:\\x', 'no-such', '']) expect([id, (await m.tool('get_type', { id })).bad]).toEqual([id, true]); expect((await m.tool('list_ids', { what: 'secrets' })).bad).toBe(true); expect((await m.ask('tools/call', { name: 'constructor' })).error.code).toBe(-32602);
    } finally { await m.end(); fs.rmSync(box, { recursive: true, force: true }); }
  }, 90000);
});

describe('a table with rules of its own', () => {
  const table = () => { let t = 1000; const room = createRoom({ realms: Object.keys(REALMS), now: () => t, soon: 1e9, guarded: true }), seat = (name) => { const s = { name, got: [] }; s.pid = room.join({ key: 'k-' + name, name, realm: 'aldermark', have: -1, id: null, send: (m) => s.got.push(structuredClone(m)) }); s.room = () => s.got.filter((m) => m.t === 'room').at(-1); s.go = () => s.got.filter((m) => m.t === 'go').at(-1); return s; }; return { room, seat, on: (ms) => { t += ms; room.beat(); } }; }, night = types.find((q) => q.id === 'long-night'), hills = types.find((q) => q.id === 'three-hills');
  it('hands the rules to everybody, and takes them away when another mode is chosen', () => {
    const { room, seat } = table(), a = seat('ann'), b = seat('bo'); room.hear(a.pid, { t: 'set', set: { own: hills } }); expect(b.room().own.id).toBe('three-hills'); room.hear(b.pid, { t: 'set', set: { own: null } }); expect(b.room().own.id).toBe('three-hills'); room.hear(a.pid, { t: 'set', set: { mode: 'conquest' } }); expect(b.room().own).toBe(null); for (const own of [[1], 'x', 7, { x: 'a'.repeat(90000) }]) { room.hear(a.pid, { t: 'set', set: { own } }); expect(b.room().own).toBe(null); } room.close();
  });
  it('one alone may begin only against the horde', () => { for (const [own, may] of [[hills, false], [night, true]]) { const { room, seat } = table(), a = seat('ann'); room.hear(a.pid, { t: 'set', set: { own } }); room.hear(a.pid, { t: 'start' }); expect([own.id, !!a.go()]).toEqual([own.id, may]); if (may) expect(a.go().setup.own.id).toBe('long-night'); room.close(); } });
  it('both devices make the same match of it', () => { const { room, seat } = table(), a = seat('ann'), b = seat('bo'); room.hear(a.pid, { t: 'set', set: { own: hills, seed: 9 } }); room.hear(a.pid, { t: 'start' }); const [x, y] = [a, b].map((q) => createSim(q.go().setup)); room.close(); expect(flat(x.rule.spots)).toBe(flat(y.rule.spots)); for (let i = 0; i < 300; i++) { step(x, []); step(y, []); } expect(fingerprint(x)).toBe(fingerprint(y)); expect(x.rule.own.id).toBe('three-hills'); });
});
