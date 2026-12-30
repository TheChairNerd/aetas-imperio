// The language in which players write what a match does: it looks like JavaScript, but it is read, checked and run here, and it knows nothing except what this file and
// the library (library.js) give it. So a game type from a stranger can do nothing to a page, it cannot run for ever, and it comes out the same on every device.
//   on kill(of: "soldiers") { give(me, 0, 0, 0, 10); }          something happens
//   function interest(loan) { return ceil(loan.owed * loan.rate / 100); }
// A graph (graph.js) becomes the same tree as a text does: { s: … } is something that is done, { e: … } a value. n: the node it came from, at: the line.
/** What the match lets a program use: sim.js puts it in here. */
export const tools = {};
/** Names no field can have. */
export const NOT = ['constructor', 'prototype', '__proto__', 'stats' /* net/snap.js packs it by itself */];
export const MOST = { steps: 20000, tick: 80000, deep: 24, list: 600, fields: 40, text: 300 };
export class Fault extends Error { constructor(text, at = 0, n = null) { super(text); this.at = at; this.n = n; } }

// ── reading ─────────────────────────────────────────────────────────────────────────────────────
const SIGNS = ['===', '!==', '=>', '==', '!=', '<=', '>=', '&&', '||', '??', '+=', '-=', '*=', '/=', '++', '--', '(', ')', '{', '}', '[', ']', ',', ';', ':', '?', '.', '+', '-', '*', '/', '%', '<', '>', '=', '!'], KEPT = new Set(['on', 'function', 'const', 'let', 'if', 'else', 'for', 'while', 'return', 'break', 'continue', 'true', 'false', 'null', 'undefined', 'constructor', 'prototype', '__proto__', 'new', 'this', 'class', 'var', 'delete', 'typeof', 'import', 'export', 'switch', 'case', 'do', 'try', 'catch', 'throw', 'async', 'await', 'yield', 'in', 'instanceof', 'void', 'with']);
/** Whether something can be called like that. */ export const canName = (s) => typeof s === 'string' && /^[A-Za-z_][A-Za-z0-9_]{0,31}$/.test(s) && !KEPT.has(s);
function lex(src) {
  const out = [], tail = out.tail = new Map(); let i = 0, line = 1, said = []; const put = (t, v) => { out.push({ t, v, at: line, ...(said.length ? { note: said.join(' ').slice(0, 400) } : {}) }); said = []; }, remark = (s) => { s = s.replace(/^[\s*/─-]+|[\s*/─-]+$/g, '').replace(/\s+/g, ' '); if (!s) return; if (out.at(-1)?.at === line) tail.set(line, s.slice(0, 400)); else said.push(s); };
  while (i < src.length) {
    const c = src[i]; if (c === '\n') { line++; i++; continue; } if (c === ' ' || c === '\t' || c === '\r') { i++; continue; }
    if (c === '/' && src[i + 1] === '/') { const a = i + 2; while (i < src.length && src[i] !== '\n') i++; remark(src.slice(a, i)); continue; } if (c === '/' && src[i + 1] === '*') { const e = src.indexOf('*/', i + 2); if (e < 0) throw new Fault('This remark never ends: */ is missing', line); remark(src.slice(i + 2, e)); for (; i < e + 2; i++) if (src[i] === '\n') line++; continue; }
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] || ''))) { const m = /^(\d+(\.\d+)?|\.\d+)(e[+-]?\d{1,2})?/i.exec(src.slice(i, i + 40)); i += m[0].length; if (/[A-Za-z_]/.test(src[i] || '')) throw new Fault(`“${m[0] + src[i]}” is no number`, line); put('num', Number(m[0])); continue; }
    if (/[A-Za-z_]/.test(c)) { let j = i; while (j < src.length && /[A-Za-z0-9_]/.test(src[j])) j++; put('id', src.slice(i, j)); i = j; continue; }
    if (c === '"' || c === "'" || c === '`') { let s = '', j = i + 1; for (; j < src.length && src[j] !== c; j++) { if (src[j] === '\n') throw new Fault('This text never ends: a quotation mark is missing', line); if (src[j] === '\\') { j++; s += src[j] === 'n' ? ' ' : src[j] ?? ''; } else s += src[j]; } if (j >= src.length) throw new Fault('This text never ends: a quotation mark is missing', line); put('str', s.slice(0, MOST.text)); i = j + 1; continue; }
    const s = SIGNS.find((q) => src.startsWith(q, i)); if (!s) throw new Fault(`“${c}” means nothing here`, line); put('op', s); i += s.length;
  }
  put('end', ''); return out;
}
const TIES = [['??'], ['||'], ['&&'], ['==', '!=', '===', '!=='], ['<', '>', '<=', '>='], ['+', '-'], ['*', '/', '%']];
/** Reads a text. whole: 'code' (events and functions), 'body' (what stands inside a function), 'value' (one expression). */
export function parse(src, whole = 'code') {
  if (typeof src !== 'string') throw new Fault('Here a text is needed'); const L = lex(src); let i = 0, deep = 0; const now = () => L[i], is = (v, k = 0) => { const q = L[i + k]; return !!q && q.t !== 'str' && q.t !== 'num' && q.v === v; }, eat = (v) => (is(v) ? L[i++] : null), said = (q) => (q.t === 'end' ? 'the end' : `“${q.v}”`);
  const need = (v) => eat(v) || (() => { throw new Fault(`Here “${v}” is needed, not ${said(now())}`, now().at); })(), name = () => { const q = now(); if (q.t !== 'id' || !canName(q.v)) throw new Fault(`Here a name is needed, not ${said(q)}`, q.at); i++; return q.v; }, inside = (f) => { if (++deep > 60) throw new Fault('Too many brackets inside each other', now().at); const r = f(); deep--; return r; };
  const list = (end, f) => { const l = []; while (!is(end)) { l.push(f()); if (!eat(',')) break; } need(end); return l; };
  function value() { return inside(() => { const at = now().at; if (now().t === 'id' && is('=>', 1)) { const p = name(); i++; return { e: 'fn', p, b: value(), at }; } if (is('(') && L[i + 1].t === 'id' && is(')', 2) && is('=>', 3)) { i++; const p = name(); i += 2; return { e: 'fn', p, b: value(), at }; } const c = tie(0); if (!eat('?')) return c; const a = value(); need(':'); return { e: 'if', c, a, b: value(), at }; }); }
  function tie(k) { if (k === TIES.length) return front(); let a = tie(k + 1); while (now().t === 'op' && TIES[k].includes(now().v)) { const q = L[i++]; a = { e: 'bin', op: { '===': '==', '!==': '!=' }[q.v] || q.v, a, b: tie(k + 1), at: q.at }; } return a; }
  function front() { return inside(() => { const q = now(); if (eat('!')) return { e: 'un', op: '!', a: front(), at: q.at }; if (eat('-')) { const a = front(); return a.e === 'num' ? { ...a, v: -a.v } : { e: 'un', op: '-', a, at: q.at }; } if (eat('+')) return front(); return behind(atom()); }); }
  function behind(o) { for (;;) { const q = now(); if (eat('.')) { const k = now(); if (k.t !== 'id' || NOT.includes(k.v)) throw new Fault('Here the name of a field is needed', k.at); i++; o = is('(') ? { e: 'call', f: k.v, args: [o, ...(i++, list(')', value))], at: q.at } : { e: 'get', o, k: k.v, at: q.at }; } else if (eat('[')) { const x = value(); need(']'); o = { e: 'at', o, i: x, at: q.at }; } else return o; } }
  function atom() {
    const q = now(), at = q.at; if (q.t === 'num') { i++; return { e: 'num', v: q.v, at }; } if (q.t === 'str') { i++; return { e: 'str', v: q.v, at }; } if (eat('(')) { const x = value(); need(')'); return x; } if (eat('[')) return { e: 'list', l: list(']', value), at };
    if (eat('{')) return { e: 'rec', l: list('}', () => { const k = now(); if (k.t !== 'str' && (k.t !== 'id' || NOT.includes(k.v))) throw new Fault('Here the name of a field is needed', k.at); if (k.t === 'str' && !/^[A-Za-z_]\w*$/.test(k.v)) throw new Fault('Here the name of a field is needed', k.at); i++; return [k.v, eat(':') ? value() : { e: 'id', v: k.v, at: k.at }]; }), at };
    if (eat('true')) return { e: 'lit', v: true, at }; if (eat('false')) return { e: 'lit', v: false, at }; if (eat('null') || eat('undefined')) return { e: 'lit', v: null, at }; if (q.t === 'id') { const v = name(); if (eat('(')) return { e: 'call', f: v, args: list(')', value), at }; return { e: 'id', v, at }; } throw new Fault(`Here a value is needed, not ${said(q)}`, at);
  }
  const block = () => inside(() => { need('{'); const l = []; while (!is('}')) { if (now().t === 'end') throw new Fault('A closing } is missing', now().at); const s = deed(); if (s) l.push(s); } i++; return l; }), body = () => (is('{') ? block() : [deed()].filter(Boolean));
  const noted = (q, s) => { const t = [q.note, ...[...new Set([q.at, L[i - 1].at])].map((k) => { const r = L.tail.get(k); L.tail.delete(k); return r; })].filter(Boolean).join(' '); if (t && s) s.note = t; return s; };
  function deed() { const q = now(); return noted(q, plainDeed()); }
  function plainDeed() {
    const at = now().at; if (eat(';')) return null;
    if (is('const') || is('let')) { i++; const v = name(), x = eat('=') ? value() : { e: 'lit', v: null, at }; eat(';'); return { s: 'let', v, x, at }; }
    if (eat('if')) { need('('); const c = value(); need(')'); const a = body(), b = eat('else') ? body() : null; return { s: 'if', c, a, b, at }; }
    if (eat('for')) { need('('); eat('const') || eat('let'); const v = name(); if (!is('of')) throw new Fault('A loop looks like this: for (const one of list) { … }', at); i++; const x = value(); need(')'); return { s: 'each', v, x, b: body(), at }; }
    if (eat('while')) { need('('); const c = value(); need(')'); return { s: 'while', c, b: body(), at }; } if (eat('return')) { const x = is(';') || is('}') || now().t === 'end' ? null : value(); eat(';'); return { s: 'ret', x, at }; } if (eat('break')) { eat(';'); return { s: 'break', at }; } if (eat('continue')) { eat(';'); return { s: 'next', at }; }
    const x = value(), q = now(), able = () => { if (!['id', 'get', 'at'].includes(x.e)) throw new Fault('Only a variable or a field can be changed', at); return x; };
    if (q.t === 'op' && ['=', '+=', '-=', '*=', '/='].includes(q.v)) { i++; const y = value(); eat(';'); return { s: 'set', to: able(), x: q.v === '=' ? y : { e: 'bin', op: q.v[0], a: x, b: y, at }, at }; } if (q.t === 'op' && (q.v === '++' || q.v === '--')) { i++; eat(';'); return { s: 'set', to: able(), x: { e: 'bin', op: q.v[0], a: x, b: { e: 'num', v: 1, at }, at }, at }; }
    if (x.e === 'call' && (is('{') || is('as'))) { const as = eat('as') ? name() : null, a = block(), b = eat('else') ? block() : null; return { s: 'later', f: x.f, args: x.args, as, a, b, at }; }
    if (x.e !== 'call') throw new Fault('This does nothing: something has to be called or changed', at); eat(';'); return { s: 'do', x, at };
  }
  if (whole === 'value') { const x = value(); if (now().t !== 'end') throw new Fault(`Here it should be over, not ${said(now())}`, now().at); return x; } if (whole === 'body') { const l = []; while (now().t !== 'end') { const s = deed(); if (s) l.push(s); } return l; }
  const out = { on: [], fn: [] }; while (now().t !== 'end') {
    const q0 = now(), at = q0.at, tail = () => { const r = [q0.note, L.tail.get(now().at)].filter(Boolean).join(' '); L.tail.delete(now().at); return r ? { note: r } : {}; }; if (eat(';')) continue; if (eat('function')) { const f = name(); need('('); const p = list(')', name), t = tail(); out.fn.push({ id: f, in: p, body: block(), at, ...t }); continue; }
    if (eat('on')) { const k = now(); if (k.t !== 'id') throw new Fault('Here the name of an event is needed', k.at); i++; const set = {}; if (eat('(')) list(')', () => { const q = now(); if (q.t !== 'id') throw new Fault('Here a setting is needed, for example of: "soldiers"', q.at); i++; need(':'); set[q.v] = value(); }); const t = tail(); out.on.push({ on: k.v, set, body: block(), at, ...t }); continue; }
    throw new Fault(`Here “on” or “function” is needed, not ${said(now())}`, at);
  } return out;
}

// ── writing: a tree as a text again ─────────────────────────────────────────────────────────────
const RANK = Object.fromEntries(TIES.flatMap((l, i) => l.map((o) => [o, i + 2])));
/** The names a value needs from outside, in the order in which they stand there. */
export function wants(x) { const out = [], go = (q, own) => { if (Array.isArray(q)) { for (const r of q) go(r, own); return; } if (!q || typeof q !== 'object') return; if (q.e === 'id') { if (!own.includes(q.v) && !out.includes(q.v)) out.push(q.v); return; } if (q.e === 'fn') return go(q.b, [...own, q.p]); for (const k of Object.keys(q)) if (k !== 'v') go(q[k], own); }; go(x, []); return out; }
/** One value as a text. */
export function show(x, up = 0) {
  const p = (r, s) => (r < up ? `(${s})` : s); switch (x.e) {
    case 'num': return x.v < 0 ? p(9, String(x.v)) : String(x.v); case 'str': return JSON.stringify(x.v); case 'lit': return String(x.v); case 'id': return x.v; case 'bin': { const r = RANK[x.op]; return p(r, `${show(x.a, r)} ${x.op} ${show(x.b, r + 1)}`); } case 'un': return p(9, x.op + show(x.a, 9)); case 'if': return p(1, `${show(x.c, 2)} ? ${show(x.a, 1)} : ${show(x.b, 1)}`);
    case 'call': return `${x.f}(${x.args.map((a) => show(a)).join(', ')})`; case 'get': return `${show(x.o, 10)}.${x.k}`; case 'at': return `${show(x.o, 10)}[${show(x.i)}]`; case 'list': return `[${x.l.map((a) => show(a)).join(', ')}]`; case 'rec': return x.l.length ? `{ ${x.l.map(([k, v]) => (v.e === 'id' && v.v === k ? k : `${k}: ${show(v)}`)).join(', ')} }` : '{}'; case 'fn': return p(0, `${x.p} => ${show(x.b)}`);
  } return '?';
}
/** What is done, as lines: [text, node]. */
export function lines(l, pad = '') {
  const out = [], put = (t, s) => out.push([pad + t, s?.n ?? null]), more = (b) => out.push(...lines(b, pad + '  ')); for (const s of l) { if (s.note) for (const t of fold(s.note)) put('// ' + t, s); switch (s.s) {
    case 'let': put(`let ${s.v} = ${show(s.x)};`, s); break; case 'set': put(`${show(s.to)} = ${show(s.x)};`, s); break; case 'do': put(`${show(s.x)};`, s); break; case 'ret': put(s.x ? `return ${show(s.x)};` : 'return;', s); break; case 'break': put('break;', s); break; case 'next': put('continue;', s); break;
    case 'if': { put(`if (${show(s.c)}) {`, s); more(s.a); let b = s.b; while (b?.length === 1 && b[0].s === 'if') { put(`} else if (${show(b[0].c)}) {`, b[0]); more(b[0].a); b = b[0].b; } if (b?.length) { put('} else {'); more(b); } put('}'); break; } case 'each': put(`for (const ${s.v} of ${show(s.x)}) {`, s); more(s.b); put('}'); break; case 'while': put(`while (${show(s.c)}) {`, s); more(s.b); put('}'); break;
    case 'later': put(`${s.f}(${s.args.map((a) => show(a)).join(', ')})${s.as ? ' as ' + s.as : ''} {`, s); more(s.a); if (s.b?.length) { put('} else {'); more(s.b); } put('}'); break;
  } } return out;
}
const fold = (t) => { const out = ['']; for (const w of t.split(' ')) { if (out.at(-1) && out.at(-1).length + w.length > 110) out.push(''); out[out.length - 1] += (out.at(-1) ? ' ' : '') + w; } return out; }, above = (o) => (o.note ? fold(o.note).map((t) => ['// ' + t, o.n ?? null]) : []);
/** Goes through everything in a tree and may put something else in its place. */
export function turn(x, f) { if (Array.isArray(x)) return x.map((q) => turn(q, f)); if (!x || typeof x !== 'object') return x; const y = f(x); if (y !== x) return y; const o = {}; for (const k of Object.keys(x)) o[k] = typeof x[k] === 'object' && x[k] !== null && k !== 'v' ? turn(x[k], f) : x[k]; return o; }
export const head = (o) => { const l = Object.entries(o.set).map(([k, v]) => `${k}: ${show(v)}`); return `on ${o.on}${l.length ? `(${l.join(', ')})` : ''} {`; };
/** A whole program as lines: [text, node]. */
export const write = (tree) => [...tree.fn.flatMap((f) => [...above(f), [`function ${f.id}(${f.in.join(', ')}) {`, f.n ?? null], ...lines(f.body, '  '), ['}', null], ['', null]]), ...tree.on.flatMap((o) => [...above(o), [head(o), o.n ?? null], ...lines(o.body, '  '), ['}', null], ['', null]])];

// ── making it run ───────────────────────────────────────────────────────────────────────────────
const isRec = (v) => v !== null && typeof v === 'object' && !Array.isArray(v), both = (v) => isRec(v) && typeof v.en === 'string' && typeof v.es === 'string', fine = (v) => (Number.isFinite(v) ? v : 0), text = (v) => (typeof v === 'string' ? v : typeof v === 'number' ? String(Math.round(v * 1000) / 1000) : v === null || v === undefined ? '' : typeof v === 'boolean' ? (v ? 'yes' : 'no') : Array.isArray(v) ? v.map(text).join(', ') : both(v) ? v.en : '…'), FIXED = new Set(['id', 'by', 'from', 'to']);
export const asText = (v) => (both(v) ? v : text(v).slice(0, MOST.text));
const plus = (a, b) => { if (typeof a === 'number' && typeof b === 'number') return fine(a + b); if (both(a) || both(b)) { const of = (v, l) => (both(v) ? v[l] : text(v)); return { en: (of(a, 'en') + of(b, 'en')).slice(0, MOST.text), es: (of(a, 'es') + of(b, 'es')).slice(0, MOST.text) }; } return (text(a) + text(b)).slice(0, MOST.text); };
const known = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
/**
 * Makes a program out of a tree. env: { lib: { name: { kind: 'value' | 'roll' | 'do', in: [{ k, t, d }], run(R, …) } }, later: { name: … }, events: { name: { gives: [names], set: { … } } }, vars: { id: 'match' | 'player' },
 * arg(type, node) -> f(value) that puts a value right, literal(type, v) -> a value or throws }. trace: note what every node does.
 * A program is { on: [{ on, set, test, run }], fn: Map, blocks: [f] }. Everything runs as f(R, F): R is the run, F holds the names of one function.
 * Faults are collected, and what has one is left out.
 */
export function compile(tree, env, faults, trace = false) {
  const fns = new Map(), blocks = [], out = { on: [], fn: fns, blocks }, say = (e, x) => { faults.push(e instanceof Fault ? { text: e.message, at: e.at || x?.at || 0, n: e.n ?? x?.n ?? null, in: x?.in ?? null } : (() => { throw e; })()); }; for (const f of tree.fn) { if (env.lib[f.id] || env.later[f.id]) say(new Fault(`“${f.id}” is already a function of the game: another name is needed`, f.at, f.n), f); else if (fns.has(f.id)) say(new Fault(`The function “${f.id}” is there twice`, f.at, f.n), f); else if (known(env.vars, f.id)) say(new Fault(`“${f.id}” is already a variable`, f.at, f.n), f); else fns.set(f.id, { id: f.id, in: f.in, run: null, kind: 'value', calls: new Set(), size: 0 }); }
  let deedOf = null; const saw = (R, n, v, more) => { const t = R.trace; if (!t || n == null) return; if (more) t.n[n] = (t.n[n] || 0) + 1; if (v !== undefined) t.v[n] = v; }, mark = trace ? (n, f) => { if (n == null || String(n).includes('#')) return f; const more = n !== deedOf; return (R, F) => { const v = f(R, F); saw(R, n, v, more); return v; }; } : (n, f) => f;
  /** Everything inside one event or function. gives: what the event knows. */
  function room(gives, me) {
    let size = 0, names = [new Map()], loops = 0; const slot = (v, x) => { if (known(gives, v)) throw new Fault(`“${v}” is given by the event and cannot be used as a name`, x.at, x.n); if (known(env.vars, v)) throw new Fault(`“${v}” is already a variable of this game type`, x.at, x.n); names.at(-1).set(v, size); return size++; }, find = (v) => { for (let i = names.length - 1; i >= 0; i--) if (names[i].has(v)) return names[i].get(v); return -1; }, deeper = (f) => { names.push(new Map()); const r = f(); names.pop(); return r; };
    const effect = (k) => { if (k === 'do') me.kind = 'do'; else if (k === 'roll' && me.kind === 'value') me.kind = 'roll'; };
    const num = (x) => { const f = val(x); if (x.e === 'num') return f; return (R, F) => { const v = f(R, F); if (typeof v === 'number') return v; if (typeof v === 'boolean') return v ? 1 : 0; throw new Fault(v == null ? 'Here a number is needed, but there is nothing' : `Here a number is needed, not “${text(v).slice(0, 40)}”`, x.at, x.n); }; };
    function call(x) {
      const f = env.lib[x.f]; if (f) { effect(f.kind); const args = pass(x, f), run = f.cost ? (R, ...a) => { if ((R.left -= f.cost) < 0) throw new Fault('Too much at once: is there a loop that never ends?', x.at, x.n); return f.run(R, ...a); } : f.run; switch (args.length) { case 0: return (R) => run(R); case 1: { const [a] = args; return (R, F) => run(R, a(R, F)); } case 2: { const [a, b] = args; return (R, F) => run(R, a(R, F), b(R, F)); } default: return (R, F) => run(R, ...args.map((a) => a(R, F))); } }
      const g = fns.get(x.f); if (!g) throw new Fault(env.later[x.f] ? `“${x.f}” needs a part in { } behind it: what happens then` : `There is no function “${x.f}”`, x.at, x.n); if (x.args.length > g.in.length) throw new Fault(`“${x.f}” takes ${g.in.length} values, not ${x.args.length}`, x.at, x.n); me.calls.add(g); const args = x.args.map(val), at = x.at, n = x.n;
      return (R, F) => { if (!g.run) throw new Fault(`“${g.id}” cannot run: it has a fault`, at, n); if (--R.left < 0) throw new Fault('Too much at once: is there a loop that never ends?', at, n); if (++R.deep > MOST.deep) throw new Fault(`“${g.id}” calls itself too often`, at, n); const G = Array(g.size).fill(null); for (let i = 0; i < args.length; i++) G[i] = args[i](R, F); const v = g.run(R, G); R.deep--; return v; };
    }
    /** The values for a function of the library: each is put right for what it is needed for. */
    function pass(x, f) {
      if (x.args.length > f.in.length) throw new Fault(`“${x.f}” takes at most ${f.in.length} values, not ${x.args.length}`, x.at, x.n);
      return f.in.map((p, i) => {
        const a = x.args[i], of = { at: a?.at || x.at, n: a?.n ?? x.n }, noMe = () => { if (!known(gives, 'me')) throw new Fault('This runs once for the whole match and knows no “me”: say who', of.at, of.n); }; if (!a || (a.e === 'lit' && a.v === null && p.d !== undefined)) { if (p.d === undefined) throw new Fault(`“${x.f}” needs a value for “${p.k}”`, x.at, x.n); const d = p.d; if (d === 'me') { noMe(); if (p.t === 'player') return (R) => R.ev.me ?? -1; } return () => d; } if (p.t === 'who' && a.e === 'str' && !['all', 'horde'].includes(a.v)) noMe();
        if (p.t === 'f') { if (a.e !== 'fn') throw new Fault(`“${x.f}” needs a small function here, like this: one => one.owed > 100`, of.at, of.n); return deeper(() => { const s = slot(a.p, a), b = val(a.b); return (R, F) => (v) => { if (--R.left < 0) throw new Fault('Too much at once: is there a loop that never ends?', of.at, of.n); F[s] = v; return b(R, F); }; }); }
        if (['num', 'str', 'lit'].includes(a.e) || (a.e === 'list' && a.l.every((q) => q.e === 'str'))) { let v; try { v = env.literal(p.t, a.e === 'list' ? a.l.map((q) => q.v) : a.v); } catch (e) { throw new Fault(e.message, of.at, of.n); } return () => v; }
        const g = val(a), right = env.arg(p.t); return (R, F) => { try { return right(g(R, F), R); } catch (e) { if (e instanceof Fault && !e.at && e.n == null) { e.at = of.at; e.n = of.n; } throw e; } };
      });
    }
    function val(x) { return mark(x.n, plain(x)); }
    function plain(x) {
      const at = x.at, n = x.n; switch (x.e) {
        case 'num': case 'str': case 'lit': { const v = x.v; return () => v; }
        case 'id': { const s = find(x.v), v = x.v; if (s >= 0) return (R, F) => F[s]; if (known(gives, v)) return (R) => R.ev[v] ?? null; if (known(env.vars, v)) { if (env.used) env.used.add(v); return (R) => R.S.own.v[v]; } throw new Fault(v === 'me' ? 'This runs once for the whole match and knows no “me”: say who' : fns.has(v) || env.lib[v] ? `“${v}” is a function: it needs brackets ( )` : `There is nothing called “${v}” here`, at, n); }
        case 'bin': {
          if (x.op === '&&' || x.op === '||' || x.op === '??') { const a = val(x.a), b = val(x.b); return x.op === '&&' ? (R, F) => a(R, F) && b(R, F) : x.op === '||' ? (R, F) => a(R, F) || b(R, F) : (R, F) => a(R, F) ?? b(R, F); }
          if (x.op === '==' || x.op === '!=') { const a = val(x.a), b = val(x.b), no = x.op === '!='; return (R, F) => ((a(R, F) ?? null) === (b(R, F) ?? null)) !== no; } if (x.op === '+') { const a = val(x.a), b = val(x.b); return (R, F) => plus(a(R, F), b(R, F)); } const a = num(x.a), b = num(x.b);
          switch (x.op) { case '-': return (R, F) => fine(a(R, F) - b(R, F)); case '*': return (R, F) => fine(a(R, F) * b(R, F)); case '/': return (R, F) => { const p = a(R, F), q = b(R, F); return q ? fine(p / q) : 0; }; case '%': return (R, F) => { const p = a(R, F), q = b(R, F); return q ? fine(p % q) : 0; }; case '<': return (R, F) => a(R, F) < b(R, F); case '>': return (R, F) => a(R, F) > b(R, F); case '<=': return (R, F) => a(R, F) <= b(R, F); default: return (R, F) => a(R, F) >= b(R, F); }
        }
        case 'un': if (x.op === '!') { const a = val(x.a); return (R, F) => !a(R, F); } else { const a = num(x.a); return (R, F) => -a(R, F); } case 'if': { const c = val(x.c), a = val(x.a), b = val(x.b); return (R, F) => (c(R, F) ? a(R, F) : b(R, F)); } case 'call': return call(x);
        case 'get': { const o = val(x.o), k = x.k; return (R, F) => { const v = o(R, F); if (Array.isArray(v) && k === 'length') return v.length; if (!isRec(v)) throw new Fault(v == null ? `There is nothing that could have a “${k}”` : `“${text(v).slice(0, 30)}” has no “${k}”`, at, n); return known(v, k) ? v[k] ?? null : null; }; }
        case 'at': { const o = val(x.o), i = val(x.i); return (R, F) => { const v = o(R, F), q = i(R, F); if (Array.isArray(v)) return Number.isInteger(q) && q >= 0 && q < v.length ? v[q] ?? null : null; if (isRec(v) && typeof q === 'string') return known(v, q) ? v[q] ?? null : null; throw new Fault('Only a list has something at a number', at, n); }; }
        case 'list': { const l = x.l.map(val); return (R, F) => l.map((f) => f(R, F)); } case 'rec': { if (x.l.length > MOST.fields) throw new Fault('Too many fields in one record', at, n); const l = x.l.map(([k, v]) => [k, val(v)]); return (R, F) => { const o = {}; for (const [k, f] of l) o[k] = f(R, F); return o; }; } case 'fn': throw new Fault('A small function like one => … only fits where the game asks for one, as in keep(list, one => …)', at, n);
      } throw new Fault('This is not known here', at, n);
    }
    const step = (R, s) => { if (--R.left < 0) throw new Fault('Too much at once: is there a loop that never ends?', s.at, s.n); if (trace) saw(R, s.n, undefined, true); };
    /** What is done answers 0: go on, 1: leave the loop, 2: next round, 3: leave the function. */
    function deed(s) { const was = deedOf; deedOf = s.n ?? null; try { return made(s); } finally { deedOf = was; } }
    function made(s) {
      switch (s.s) {
        case 'let': { const x = val(s.x), k = names.at(-1).has(s.v) ? names.at(-1).get(s.v) : slot(s.v, s); return (R, F) => { step(R, s); const v = F[k] = x(R, F); if (trace) saw(R, s.n, v); return 0; }; } case 'do': { const x = val(s.x); return (R, F) => { step(R, s); x(R, F); return 0; }; } case 'ret': { const x = s.x ? val(s.x) : () => null; return (R, F) => { step(R, s); const v = R.back = x(R, F); if (trace) saw(R, s.n, v); return 3; }; } case 'break': case 'next': if (!loops) throw new Fault('There is no loop to leave here', s.at, s.n); return s.s === 'break' ? () => 1 : () => 2;
        case 'set': {
          const x = val(s.x), t = s.to; if (t.e === 'id') { const k = find(t.v), v = t.v; if (k >= 0) return (R, F) => { step(R, s); const q = F[k] = x(R, F); if (trace) saw(R, s.n, q); return 0; }; if (known(gives, v)) throw new Fault(`“${v}” is given by the event and cannot be changed`, t.at, t.n ?? s.n); if (!known(env.vars, v)) throw new Fault(`There is no variable “${v}”`, t.at, t.n ?? s.n); if (env.vars[v] === 'player') throw new Fault(`“${v}” is a variable of every player: ${v}[me] = …`, t.at, t.n ?? s.n); effect('do'); return (R, F) => { step(R, s); const q = R.S.own.v[v] = x(R, F); if (trace) saw(R, s.n, q); return 0; }; }
          effect('do'); const o = val(t.o), i = t.e === 'at' ? val(t.i) : null, k = t.k; return (R, F) => { step(R, s); const v = o(R, F), w = x(R, F) ?? null, q = i ? i(R, F) : k; if (trace) saw(R, s.n, w); if (Array.isArray(v)) { if (!Number.isInteger(q) || q < 0 || q >= v.length) throw new Fault(`This list has nothing at ${text(q)}`, s.at, s.n); v[q] = w; return 0; } if (!isRec(v) || typeof q !== 'string' || NOT.includes(q) || !/^[A-Za-z_]\w{0,31}$/.test(q)) throw new Fault('Only a list or a record can be changed like this', s.at, s.n); if (known(v, q)) { if (FIXED.has(q)) throw new Fault(`“${q}” stays what it is`, s.at, s.n); if (typeof v[q] === 'number' && typeof w !== 'number') throw new Fault(`“${q}” is a number and stays one`, s.at, s.n); } else if (Object.keys(v).length >= MOST.fields) throw new Fault('Too many fields in one record', s.at, s.n); v[q] = w; return 0; };
        }
        case 'if': { const c = val(s.c), a = many(s.a), b = s.b ? many(s.b) : null; return (R, F) => { step(R, s); const v = c(R, F); if (trace) saw(R, s.n, !!v); return v ? a(R, F) : b ? b(R, F) : 0; }; }
        case 'each': { const x = val(s.x); loops++; const [k, b] = deeper(() => [slot(s.v, s), many(s.b)]); loops--; return (R, F) => { step(R, s); const l = x(R, F); if (!Array.isArray(l)) throw new Fault('Here a list is needed', s.at, s.n); for (const v of l.slice()) { step(R, s); F[k] = v; if (trace) saw(R, s.n, v); const r = b(R, F); if (r === 1) break; if (r === 3) return 3; } return 0; }; }
        case 'while': { const c = val(s.c); loops++; const b = many(s.b); loops--; return (R, F) => { while (c(R, F)) { step(R, s); const r = b(R, F); if (r === 1) break; if (r === 3) return 3; } return 0; }; }
        case 'later': {
          const f = env.later[s.f]; if (!f) throw new Fault(`“${s.f}” takes no part in { }`, s.at, s.n); effect('do'); const args = pass({ f: s.f, args: s.args, at: s.at, n: s.n }, f), was = loops; if (s.as && !f.as) throw new Fault(`“${s.f}” gives nothing back that could have a name`, s.at, s.n); loops = 0;
          const make = (l, as) => { const id = blocks.length; blocks.push(null); const k = deeper(() => { const at = as ? slot(as, s) : -1; blocks[id] = { run: many(l), size: 0, as: at, need: [...names.flatMap((m) => [...m.values()])].filter((q) => q !== at) }; return id; }); sized.push(blocks[id]); return k; }, a = make(s.a, s.as), b = s.b?.length ? make(s.b, null) : -1; loops = was; return (R, F) => { step(R, s); f.run(R, { a, b, env: (id) => (id < 0 ? null : blocks[id].need.map((q) => [q, F[q] ?? null])) }, ...args.map((g) => g(R, F))); return 0; };
        }
      } throw new Fault('This is not known here', s.at, s.n);
    }
    const sized = [], many = (l) => deeper(() => { const f = []; for (const s of l) try { f.push(deed(s)); } catch (e) { say(e, { at: s.at, n: s.n, in: me.id }); } if (f.length === 1) return f[0]; return (R, F) => { for (let i = 0; i < f.length; i++) { const r = f[i](R, F); if (r) return r; } return 0; }; });
    return { slot, val, many, close: () => { for (const b of sized) b.size = size; return size; } };
  }
  for (const f of tree.fn) { const g = fns.get(f.id); if (!g || g.run) continue; const r = room({ me: 1 }, g), was = faults.length; try { for (const p of f.in) r.slot(p, f); } catch (e) { say(e, { ...f, in: f.id }); continue; } const b = r.many(f.body); g.size = r.close(); if (faults.length === was) g.run = (R, F) => { R.back = null; b(R, F); const v = R.back; R.back = null; return v; }; }
  /* what a function does, everything does that calls it */ for (let again = true; again;) { again = false; for (const g of fns.values()) for (const q of g.calls) if (q.kind !== g.kind && (q.kind === 'do' || g.kind === 'value')) { g.kind = q.kind; again = true; } }
  for (const o of tree.on) {
    const d = env.events[o.on]; if (!d) { say(new Fault(`There is no event “${o.on}”`, o.at, o.n), o); continue; } const gives = Object.fromEntries(d.gives.filter((k) => k !== 'me' || (!d.whole && o.set.for?.v !== 'match')).map((k) => [k, 1])), me = { id: 'on ' + o.on, kind: 'value', calls: new Set() }, r = room(gives, me), set = {}; let test = null, bad = false;
    for (const [k, x] of Object.entries(o.set)) try { if (k === 'if') { test = r.val(x); if (me.kind === 'do' || [...me.calls].some((g) => g.kind === 'do')) throw new Fault('A condition may only look, not do anything', x.at || o.at, x.n ?? o.n); continue; } const t = d.set[k]; if (!t) throw new Fault(`“${o.on}” has no setting “${k}”`, x.at || o.at, x.n ?? o.n); const v = x.e === 'list' ? x.l.map((q) => q.v) : ['num', 'str', 'lit'].includes(x.e) ? x.v : x.e === 'call' && x.f === 'words' && x.args.length === 2 && x.args.every((q) => q.e === 'str') ? { en: x.args[0].v, es: x.args[1].v } : undefined; if (v === undefined) throw new Fault(`“${k}” has to be written down here: it cannot be worked out`, x.at || o.at, x.n ?? o.n); set[k] = env.literal(t, v); } catch (e) { say(e instanceof Fault ? e : new Fault(e.message, x.at || o.at, x.n ?? o.n), o); bad = true; }
    for (const [k, t] of Object.entries(d.set)) if (!t.endsWith('?') && set[k] === undefined) { say(new Fault(`“${o.on}” needs a value for “${k}”`, o.at, o.n), o); bad = true; } if (d.if && !test) { say(new Fault(`“${o.on}” needs a condition: when is it to happen?`, o.at, o.n), o); bad = true; } const b = r.many(o.body); if (bad) continue; const size = r.close(), n = o.n; out.on.push({ on: o.on, set, size, test: test && ((R) => test(R, Array(size).fill(null))), run: trace ? (R) => { saw(R, n, R.ev, true); b(R, Array(size).fill(null)); } : (R) => { b(R, Array(size).fill(null)); }, empty: !o.body.length, n });
  } return out;
}
