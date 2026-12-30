// The code of a game type while a match runs: its sheets (texts and graphs) become one program, what happens in the match runs parts of it, and what waits or asks goes on later.
// Everything it remembers lies in S.own as plain data: v the variables, wait what is to happen later, ask the open questions, panel the windows, trouble what went wrong.
import { TPS } from './data.js';
import { parse, compile, Fault, MOST, tools } from './script.js';
import { LIB, BLOCKS, HAPPENS, HOOKS, speller } from './library.js';
import { treeOf, paramsOf } from './nodes.js';
import { recount } from './own.js';

const MADE = new WeakMap(), SPIED = new WeakMap(), SPIES = new WeakMap(), LOAD = new WeakMap(), sorry = 'The game cannot do this';
/** Puts the sheets of a document together: { tree, faults: [{ text, n }], prog, loose, fns: name -> { in, kind, note } }. n: "sheet/node" or "sheet#line". trace: it notes what every node does. */
export function build(doc, trace = false) {
  const at = trace ? SPIED : MADE, had = at.get(doc); if (had) return had; const faults = [], code = doc.code || {}, fns = new Map(), say = (f) => { if (faults.length < 60 && !faults.some((q) => q.n === f.n && q.text === f.text)) faults.push({ text: f.text, n: f.n ?? f.in ?? '' }); };
  for (const s of code.sheets || []) { if (s.text !== undefined) { try { for (const f of parse(s.text).fn) if (!fns.has(f.id)) fns.set(f.id, { in: f.in, kind: 'value', note: f.note || '' }); } catch { /* said below */ } } else for (const n of s.nodes) if (n.do === 'function' && n.set?.name && !fns.has(n.set.name)) fns.set(n.set.name, { in: paramsOf(n), kind: 'value', note: (typeof n.note === 'object' ? n.note.en : n.note) || '' }); }
  const tree = { on: [], fn: [] }, loose = {}, vars = Object.fromEntries((code.vars || []).map((v) => [v.id, v.of])), used = new Set(); for (const s of code.sheets || []) { const t = treeOf(s, fns, say); tree.on.push(...t.on); tree.fn.push(...t.fn); loose[s.id] = t.loose; }
  const prog = compile(tree, { lib: LIB, later: BLOCKS, events: HAPPENS, vars, used, ...speller(doc) }, { push: say }, trace); for (const [k, f] of prog.fn) if (fns.has(k)) fns.get(k).kind = f.kind;
  for (const [k, [ins]] of Object.entries(HOOKS)) { const f = prog.fn.get(k), t = tree.fn.find((q) => q.id === k); if (!f) continue; if (f.in.length !== ins.length) say({ text: `“${k}” has to take: ${ins.join(', ')}`, n: t.n }); if (f.kind !== 'value') say({ text: `“${k}” is asked by the game at any time: it may only look, not change anything`, n: t.n }); }
  const out = { tree, faults, prog, loose, fns, used }; at.set(doc, out); return out;
}
/** Whether the engine finds a function of this type for one of its own questions (HOOKS in library.js). */
export const answers = (S, k) => !!S.own && !!S.rule.own.code && build(S.rule.own).prog.fn.get(k)?.kind === 'value';
/** Notes from now on what every node of this match does: { n: how often, v: the last value }. For the workshop. */
export function spy(S) { let t = SPIES.get(S); if (!t) SPIES.set(S, t = { n: {}, v: {} }); return t; }
export const programOf = (S) => (S.rule.own?.code ? build(S.rule.own, SPIES.has(S)).prog : null);
export function begin(S) { const n = S.players.length, copy = (v) => JSON.parse(JSON.stringify(v)); Object.assign(S.own, { v: Object.fromEntries((S.rule.own.code.vars || []).map((v) => [v.id, v.of === 'player' ? S.players.map(() => copy(v.start)) : copy(v.start)])), wait: [], ask: [], panel: Array(n).fill(null), trouble: [] }); }

function trouble(S, text, n) { const T = S.own.trouble, t = T.find((q) => q.n === n && q.text === text); if (t) t.c = Math.min(9999, t.c + 1); else if (T.length < 12) T.push({ n, text, at: S.tick, c: 1 }); }
/** Runs a piece of the program. f: (R) => …, back: what it gives. */
function play(S, act, f, ev) {
  if (S.own.halt) return undefined; let L = LOAD.get(S); if (!L || L.tick !== S.tick) LOAD.set(S, L = { tick: S.tick, left: MOST.tick }); const most = Math.min(MOST.steps, L.left), R = { S, act, ev, left: most, deep: 0, back: null, trace: SPIES.get(S) || null, prog: LATER };
  try { return f(R); } catch (e) { trouble(S, e instanceof Fault ? e.message : sorry, e.n ?? ev.at ?? ''); return undefined; } finally { L.left -= most - Math.max(0, R.left); }
}
export const wanted = (S, act, o, ev) => !o.test || !!play(S, act, o.test, ev), fire = (S, act, o, ev) => { if (!o.empty) play(S, act, o.run, ev); };
/** Asks a function of the type for a number. sim: the match itself asks, so what goes wrong is noted; a screen may ask at any time and leaves no trace. */
export function hook(S, k, args, least, most, sim = false) {
  recount(S); const g = programOf(S).fn.get(k), R = { S, act: tools, ev: { me: -1 }, left: 4000, deep: 0, back: null, trace: sim ? SPIES.get(S) || null : null, prog: LATER }, F = Array(g.size).fill(null); args.forEach((a, i) => { F[i] = a; }); let v; try { v = g.run ? g.run(R, F) : null; if (typeof v !== 'number') throw new Fault(`“${k}” has to give back a number`); } catch (e) { if (sim) trouble(S, e instanceof Fault ? e.message : sorry, e.n ?? k); return null; } finally { if (!sim) recount(S); } return Math.min(most, Math.max(least, v));
}

// ── later ───────────────────────────────────────────────────────────────────────────────────────
const LATER = {
  put(R, b, q) { const W = R.S.own.wait; if (W.length >= 300) throw new Fault('Too much is waiting already'); W.push({ at: q.at, b: b.a, env: b.env(b.a), ev: { ...R.ev } }); },
  ask(R, b, q) { const A = R.S.own.ask, o = { id: R.S.nextId++, ...q, a: b.a, b: b.b, env: b.env(b.a), ev: { ...R.ev } }; if (A.filter((x) => x.p === q.p).length >= 4) throw new Fault('This player has too many open questions'); A.push(o); },
};
const goOn = (S, act, b, env, ev, v) => { const B = b >= 0 && programOf(S).blocks[b]; if (B) play(S, act, (R) => { const F = Array(B.size).fill(null); for (const [k, x] of env) F[k] = x; if (B.as >= 0) F[B.as] = v ?? null; B.run(R, F); }, ev); };
function settle(S, act, q, v) { S.own.ask = S.own.ask.filter((x) => x !== q); const num = q.least !== undefined, no = v === null || v === undefined || v === false; if (no) return goOn(S, act, q.b, q.env, q.ev, null); if (num) { v = Number(v); if (!Number.isFinite(v)) v = q.least; v = Math.min(q.most, Math.max(q.least, q.least + Math.round((v - q.least) / q.by) * q.by)); v = Math.round(v * 1000) / 1000; } goOn(S, act, q.a, q.env, q.ev, num ? v : true); }
/** The order { k: 'reply', id, v }: a player answers a question. */
export function reply(S, P, c, act) { const q = S.own?.ask?.find((x) => x.id === c.id && x.p === P.id); if (!q || (c.v !== null && !['number', 'boolean'].includes(typeof c.v))) return false; settle(S, act, q, c.v); return true; }
/** What is due now: what waited, and the questions nobody has answered. Once in a while it is weighed what the program keeps. */
export function later(S, act) {
  const O = S.own; if (O.wait.length) { const due = O.wait.filter((w) => w.at <= S.tick); if (due.length) { O.wait = O.wait.filter((w) => w.at > S.tick); for (const w of due) if (!S.over) goOn(S, act, w.b, w.env, w.ev); } }
  for (const q of O.ask.slice()) { if (S.over) break; const P = S.players[q.p]; if (!P?.alive || S.tick >= q.end) settle(S, act, q, null); else if (P.ai) settle(S, act, q, q.auto ?? null); }
  if (S.tick % (TPS * 5) === 0 && !O.halt) { let n = 0; const go = (v, deep) => { if (++n > 30000 || deep > 12) { n = 1e9; return; } if (v && typeof v === 'object') for (const k of Object.keys(v)) { go(v[k], deep + 1); if (n >= 1e9) return; } }; for (const k of ['v', 'wait', 'ask', 'panel']) go(O[k], 0); if (n >= 1e9) { O.halt = 1; O.v = {}; O.wait = []; O.ask = []; O.panel.fill(null); trouble(S, 'The variables hold too much: the code of this game type has been stopped', ''); } }
}
/** What two devices have to agree on. */
export function markCode(S, mix) { const O = S.own; let left = 500; const go = (v) => { if (--left < 0) return; if (typeof v === 'number') mix(v * 1000); else if (typeof v === 'string') { mix(v.length); if (v) mix(v.charCodeAt(0) * 31 + v.charCodeAt(v.length - 1)); } else if (v && typeof v === 'object') for (const k of Object.keys(v)) go(v[k]); else mix(v ? 2 : 3); }; go(O.v); mix(O.wait.length); for (const q of O.ask) mix(q.id); for (const w of O.wait) mix(w.at); }
