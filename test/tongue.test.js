// Nothing the player can read may stay English when they play in Spanish. This reads the code itself: every text in it has to be in src/words/es*.js, or in the list of
// things that are not for reading.
import { STATES } from '../src/sim/credit.js'; import { LEVELS, TEMPERS, CHANCE } from '../src/sim/temper.js';
import { describe, it, expect } from 'vitest'; import { parseAst } from 'vite'; import fs from 'node:fs'; import path from 'node:path';
import es, { more } from '../src/words/es.js'; import rules from '../src/words/es-rules.js'; import { SPOKEN, TALE } from '../src/words/es-tale.js'; import { LINES, WHO } from '../src/campaign/script.js'; import { table, translate } from '../src/ui/tongue.js';
import { WHEN, WHAT, DEED, RUNS, PEOPLE, OWNER, SPOT, GOOD, SEASON } from '../src/rules/parts.js'; import { PIECES } from '../src/rules/pieces.js'; import { SIGNS, KEYS, USUAL, LOOKS, TRADES, AIMS, GROUPS } from '../src/sim/own.js'; import { UNITS, BUILDINGS, TECHS, CHARTERS, REALMS } from '../src/sim/data.js'; import { NUKES } from '../src/sim/state.js'; import { NOTES } from '../src/ui/words.js'; import { MODES } from '../src/sim/modes.js'; import { MAPS } from '../src/sim/map.js'; import { allChapters, CAMPAIGNS } from '../src/campaign/index.js';
const game = { ...es, exact: new Map(es.exact), forms: [...es.forms] }; /* what the game itself knows: the words of the workshop are only loaded there */ more(rules);
const list = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? list(path.join(d, e.name)) : [path.join(d, e.name).replaceAll('\\', '/')]));
const FILES = ['src/main.js', 'src/match.js', 'server/referee.js', 'src/view/epochs.js', 'src/view/street.js', ...['data', 'later', 'modes', 'map', 'state', 'sim', 'temper', 'tale'].map((n) => `src/sim/${n}.js`), ...list('src/ui').filter((f) => f.endsWith('.js') && f !== 'src/ui/tune.js' /* only for whoever works on the game */), ...list('src/net'), 'src/rules/everybody.js', ...list('src/campaign').filter((f) => !f.endsWith('script.js'))];
// Names of people and places, keys on the keyboard, words the code itself uses, and codes that are typed.
const SAME = new Set(fs.readFileSync(new URL('./same-in-every-tongue.txt', import.meta.url), 'utf8').split(/\r?\n/).filter(Boolean));
const code = (s) => /[{};<>]|gradient\(|^\.|^#|^M\d|\/\w+\.\w+|rgba?\(|\dpx|^\d|calc\(|var\(--|^[A-Z_0-9]+$|^[a-z]+[-_:.][\w.-]+$|=>|^\s*$/.test(s);
const looks = (s) => /[A-Za-z]{2}/.test(s) && !code(s) && (/^[A-ZÀ-Þ“‘]/.test(s.trim()) || /[a-z]{2,} [a-z(]/.test(s) || /^ .*[a-z]{2}|[a-z]{2}.* $/.test(s));
function texts(file, only = null) {
  const src = fs.readFileSync(file, 'utf8'), out = new Set(), walk = (n) => {
    if (!n || typeof n !== 'object') return; if (Array.isArray(n)) { n.forEach(walk); return; } if (n.type === 'ImportDeclaration' || n.type === 'ImportExpression' || n.type === 'ThrowStatement') return;
    if (n.type === 'CallExpression' && /^console\.|querySelector|addEventListener$|matchMedia/.test(src.slice(n.callee.start, n.callee.end))) { n.arguments.filter((a) => a.type !== 'Literal' && a.type !== 'TemplateLiteral').forEach(walk); return; }
    if (n.type === 'Literal') { if (typeof n.value === 'string' && looks(n.value)) out.add(n.value); return; }
    if (n.type === 'TemplateLiteral') { const t = n.quasis.map((q, i) => q.value.cooked + (n.expressions[i] ? '\u0001' : '')).join(''); if (looks(t.replaceAll('\u0001', 'X')) && /[A-Za-z]{2}/.test(t)) out.add(t); n.expressions.forEach(walk); return; }
    for (const k in n) if (k !== 'type') walk(n[k]);
  }, seek = (n) => { if (!n || typeof n !== 'object') return; if (Array.isArray(n)) { n.forEach(seek); return; } if (n.type === 'CallExpression' && only.test(src.slice(n.callee.start, n.callee.end))) n.arguments.forEach(walk); for (const k in n) if (k !== 'type') seek(n[k]); }; (only ? seek : walk)(parseAst(src).body); return out;
}
describe('Spanish', () => {
  for (const f of FILES) it(f, () => { const miss = new Set(); for (const s of texts(f)) if (!SAME.has(s.replaceAll('\u0001', '{}').trim())) translate(s.replaceAll('\u0001', 'Zz'), game, { add: (t) => { const q = t.replaceAll('Zz', '{}'); if (!SAME.has(q)) miss.add(q); } }); expect([...miss]).toEqual([]); });
  // the rules workshop: the page itself, what the reader of the rules and the check say, and every table that is shown in a chooser
  for (const [f, only] of [['src/rules/page.js'], ['src/rules/guide.js'], ['src/rules/parts.js'], ['src/rules/trial.js'], ['src/sim/own.js', /^(say|thing|things)$/]]) it(f, () => { const miss = new Set(); for (const s of texts(f, only)) if (!SAME.has(s.replaceAll('\u0001', '{}').trim())) translate(s.replaceAll('\u0001', 'Zz'), es, { add: (t) => { const q = t.replaceAll('Zz', '{}'); if (!SAME.has(q) && q !== 'Bram') miss.add(q); } }); expect([...miss]).toEqual([]); });
  it('every word in the choosers of the rules workshop', () => { const miss = new Set(), all = [...[WHEN, WHAT, DEED, RUNS, PEOPLE, OWNER, SPOT, GOOD, SEASON, SIGNS, KEYS, USUAL, LOOKS].flatMap((T) => Object.values(T)), ...Object.values(TRADES).map((t) => t[0]), ...Object.values(AIMS).map((a) => a.say), ...Object.values(GROUPS).map((g) => g[0]), ...PIECES.flatMap((p) => [p.name, p.note, p.name.replace(/^Button: /, '')])]; for (const t of all) if (!es.exact.has(t)) translate(t, es, miss); expect([...miss]).toEqual([]); });
  it('every spoken line has both languages', () => { expect(Object.keys(SPOKEN).filter((k) => !LINES[k])).toEqual([]); expect(Object.keys(LINES).filter((k) => !SPOKEN[k])).toEqual([]); expect(Object.values(WHO).filter((n) => !es.exact.has(n))).toEqual([]); });
  it('the storyteller keeps to words that fit every screen and every version', () => { const bad = Object.entries(SPOKEN).filter(([, t]) => /\b(toca|tocar|clic|pulsa)\b/i.test(t) && !/toque/i.test(t) || /Edad (de|del|Oscura|Feudal|Moderna|Industrial|Espacial)/.test(t)); expect(bad).toEqual([]); });
  it('every name and note of the rules', () => {
    const miss = new Set(), look = (o, deep = 0) => { if (!o || typeof o !== 'object' || deep > 4) return; for (const [k, v] of Object.entries(o)) { if (['name', 'note', 'names', 'perks', 'lines', 'what', 'power', 'no'].includes(k)) for (const t of [v].flat()) { if (typeof t === 'string') translate(t, es, miss); else look(t, deep + 1); } else if (typeof v === 'object') look(v, deep + 1); } };
    for (const T of [UNITS, BUILDINGS, TECHS, CHARTERS, REALMS, MODES, MAPS, STATES, LEVELS, TEMPERS, { CHANCE }]) look(T); expect([...miss].filter((t) => !SAME.has(t))).toEqual([]);
  });
  it('every word of every chapter', () => { const miss = new Set(); for (const c of CAMPAIGNS) for (const t of [c.name, c.note]) translate(t, es, miss); for (const { chapter: c } of allChapters()) for (const t of [c.name, c.date, c.place, c.teaches, ...(c.learned || [])]) if (t) translate(t, es, miss); expect([...miss]).toEqual([]); });
  it('finds texts with something in them, lists and several sentences', () => {
    const T = (s) => translate(s, es); expect(T('Needs the Steam Age')).toBe('Requiere la Edad del Vapor'); expect(T('First build a House')).toBe('Primero construye: Casa'); expect(T('Strong against spearmen, archers and rams.')).toBe('Fuerte contra lanceros, arqueros y arietes.');
    expect(T('Hits 7 from 5 tiles · Armour 2')).toBe('Golpe 7 a 5 casillas · Armadura 2'); expect(T('No room here. Drag it to its new place.')).toBe('Aquí no cabe. Arrástralo a su nuevo lugar.'); expect(T(' Bram has fallen')).toBe(' Bram ha caído'); expect(T('Bram')).toBe('Bram');
  });
  it('no line is there twice with two meanings', () => { const seen = new Map(), two = []; for (const f of ['src/words/es.js', 'src/words/es-tale.js', 'src/words/es-rules.js']) for (const l of fs.readFileSync(f, 'utf8').split('\n')) { const i = l.indexOf('|'); if (i < 1 || l.startsWith('##') || l.startsWith('//') || /^(const|for|export|import|  )/.test(l)) continue; const a = l.slice(0, i), b = l.slice(i + 1); if (seen.has(a) && seen.get(a) !== b) two.push([a, seen.get(a), b]); seen.set(a, b); } expect(two).toEqual([]); });
});
it('words in the style sheet are there for both languages', () => { const css = fs.readFileSync('src/ui/style.css', 'utf8'), words = [...css.matchAll(/([^{}]*)\{[^{}]*content: *'([^']*[A-Za-z]{2}[^']*)'/g)].map((m) => [m[1].trim(), m[2]]); for (const [who, text] of words) if (!who.startsWith(':lang')) expect(css.includes(`:lang(es) ${who} {`), text).toBe(true); });
it('a text of the table may get a full stop on the screen', () => {
  const W = es; for (const n of Object.values(NUKES)) { const a = translate(` ${n.name}. `, W), b = translate(n.note + '.', W), left = new Set(); translate(n.note + '.', W, left); expect(a).not.toContain('Nuke'); expect(b).toMatch(/[^.]\.$/); expect([...left]).toEqual([]); expect(b).not.toBe(n.note + '.'); }
});
it('the note of every unit is Spanish also with other sentences around it', () => {
  for (const [k, n] of Object.entries(NOTES)) { const left = new Set(), t = translate(`${n} Strong against line soldiers, grenadiers and rockets and villagers.`, es, left); expect([k, ...left]).toEqual([k]); expect(t).toContain('soldados de línea, granaderos y cohetes y aldeanos'); }
});
