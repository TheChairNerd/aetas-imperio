// The fields of nodes: what stands in a port that no wire leads to. Every type of value has its own control; everywhere a formula can stand instead.
import { el, icon } from '../ui/dom.js';
import { parse, show } from '../sim/script.js';
import { WORDS } from '../sim/library.js';
import { field } from '../sim/nodes.js';
import { WHO, KEYS, TRADES } from '../sim/tables.js';
import { tap, GOOD, SEASON, SPOT } from './parts.js';

/** What the ports are called on the nodes. In the code they keep their own names. */
export const PORTS = {
  who: 'who', p: 'player', of: 'which', n: 'how much', secs: 'seconds', place: 'place', if: 'if', list: 'list', x: 'value', value: 'value', one: 'each one', run: 'run', next: 'next', yes: 'yes', no: 'no', do: 'do', later: 'later', good: 'goods', from: 'from', to: 'to', food: 'food', wood: 'wood', stone: 'stone', gold: 'gold', at: 'where', march: 'marches', key: 'property', mul: 'times', add: 'plus', part: 'part', kind: 'kind', on: 'on', how: 'message', text: 'text', mood: 'mood', title: 'title', lines: 'lines', button: 'button', en: 'English', es: 'Spanish', usual: 'usually', state: 'rating', loan: 'loan', offer: 'offer', rate: 'interest %', terms: 'payments', what: 'what', give: 'gives', get: 'gets', foe: 'enemy', u: 'unit', r: 'radius', y: 'y', fight: 'fights', id: 'counter', a: 'a', b: 'b', least: 'least', most: 'most', step: 'step', computer: 'computer says', f: 'one => …', list2: 'list', me: 'me', rival: 'the other one', due: 'due loans', for: 'for', once: 'only once', wait: 'pause', unit: 'unit',
};
/** What a port is called on a node: [text, whether it is a name somebody has given or a name in the code]. */
export function labelOf(n, s, k, into = true) { if (s.own || n.do === 'function') return [k, true]; if ((k === 'x' || k === 'y') && (s.head || s.in.some((q) => q.k === 'y'))) return [k, true]; if (k === 'one' && into) return ['item', false]; return PORTS[k] ? [PORTS[k], false] : [k, true]; }
/** Fields for code: nothing corrects them. */
export const calm = (i) => { i.spellcheck = false; for (const [k, v] of [['spellcheck', 'false'], ['autocorrect', 'off'], ['autocapitalize', 'off'], ['autocomplete', 'off']]) i.setAttribute(k, v); return i; };
const FORS = { player: 'every player', side: 'every side', match: 'the whole match' }, NAMES = { good: GOOD, goodall: { ...GOOD, all: 'all goods' }, season: SEASON, at: SPOT, mood: { good: 'good news', bad: 'bad news' }, bomb: { thermo: 'thermobaric bomb', nuke: 'nuclear bomb' }, state: { super: 'AAA super', solid: 'A healthy', lever: 'B leveraged', crisis: 'C crisis', bomb: 'D fiscal bomb' }, for: FORS, news: { paid: 'paid', late: 'late', settled: 'settled' }, who: { me: 'me', side: 'my side', allies: 'my allies', foes: 'my enemies', foe: 'the strongest enemy', rival: 'the other one', all: 'everybody', horde: 'the horde' }, boostkey: { ...Object.fromEntries(Object.keys(KEYS).map((k) => [k, KEYS[k]])), ...Object.fromEntries(Object.keys(TRADES).map((k) => [k, TRADES[k][0]])) } };
export const WORDY = NAMES, THINGS = ['units', 'houses', 'things', 'techs', 'unit', 'house', 'tech', 'any', 'boost'];
/** Of what kind a value is, for the colour of its wire. */
export const tone = (t) => { t = String(t || '').replace('?', ''); return ['number', 'secs'].includes(t) ? 'number' : t === 'yesno' ? 'yesno' : ['player', 'anyone', 'who'].includes(t) ? 'player' : ['list', 'units#'].includes(t) ? 'list' : ['loan', 'offer', 'record'].includes(t) ? 'record' : t === 'one' ? 'unit' : t === 'value' || t === 'f' ? 'value' : 'text'; };
/** Whether a wire between two ports makes sense. */
export function fitting(from, to) { const a = tone(from), b = tone(to), t = String(to).replace('?', ''); if (t === 'f') return false; if (a === 'value' || b === 'value' || a === b || t === 'text') return true; if (b === 'yesno' || (b === 'number' && a === 'yesno')) return true; if (t === 'who' && a === 'list') return true; if (t === 'units#' && a === 'unit') return true; if (t === 'at' && a === 'record') return true; return false; }

/** What stands in a field, as code. */
export function asCode(v) { if (v === undefined) return ''; if (v && typeof v === 'object' && !Array.isArray(v) && typeof v.fx === 'string') return v.fx; try { return show(field(v)); } catch { return ''; } }
/** Code as what stands in a field: numbers and simple words by themselves, everything else is a formula. */
export function fromCode(s) { s = s.trim(); if (!s) return undefined; if (/^-?\d+(\.\d+)?$/.test(s)) return Number(s); if (s === 'true' || s === 'false') return s === 'true'; const m = /^"([^"\\]*)"$/.exec(s); return m ? m[1] : { fx: s }; }
export const sound = (s, whole = 'value') => { try { parse(s, whole); return ''; } catch (e) { return e.message; } };

/** env(): { vars, counters, places, buttons, lang }. parts: the controls of the workshop. */
export function createFields({ env, parts, name }) {
  /** A line of code. */
  function line(value, set, { ph = '', read = fromCode, write = asCode, whole = 'value', cls = '', words = false } = {}) {
    const i = calm(el('input.g-code' + cls, { type: 'text', value: write(value), placeholder: ph, maxLength: 600 })), look = () => { const e = i.value.trim() && (!words || i.value.startsWith('=')) ? sound(i.value.replace(/^\s*=/, ''), whole) : ''; i.classList.toggle('odd', !!e); i.title = e; }; look(); i.addEventListener('input', () => { look(); set(read(i.value)); }); i.addEventListener('keydown', (e) => { if (e.key === 'Enter') i.blur(); }); return i;
  }
  const isFx = (v) => !!v && typeof v === 'object' && !Array.isArray(v) && typeof v.fx === 'string', FX = '\u0192';
  /** big: in the panel at the side, where there is room. d: what is taken when nothing stands here. redraw: the field turns into another one. */
  function control(type, value, set, { d, big = false, redraw = () => {} } = {}) {
    const may = String(type).endsWith('?'), t = String(type).replace('?', ''), ph = d === undefined ? (may ? '—' : '?') : d === null ? '—' : String(d), E = env(), with2 = (c) => (big ? el('span.g-with', c, tap(el('button.w-small.g-fx' + (isFx(value) ? '.on' : ''), { title: 'Work it out with a formula' }, FX), () => { set(isFx(value) ? undefined : { fx: asCode(value) }); redraw(); })) : c), choose = (o, more = {}) => { const l = { ...(d !== undefined || may ? { '': name(t, d) || '—' } : value === undefined ? { '': '…' } : {}), ...o, ...more }; if (d !== undefined && d !== null && l[d] !== undefined) delete l['']; const s = parts.pick({ ...l, ...(big ? {} : { '=': 'Formula…' }) }, value ?? (d !== undefined && d !== null && l[d] !== undefined ? d : ''), (v) => { if (v === '=') { set({ fx: '' }); redraw(); } else set(v === '' || v === String(d) ? undefined : v); }); return with2(s); };
    if (isFx(value) && t !== 'text' && t !== 'f' && (NAMES[t] || THINGS.includes(t) || ['counter', 'place', 'button', 'yesno'].includes(t))) return with2(line(value, (v) => set(v === undefined ? { fx: '' } : typeof v === 'object' ? v : { fx: asCode(v) }), { ph: 'formula', write: (v) => v.fx }));
    if (t === 'at') return choose({ ...SPOT, ...Object.fromEntries(Object.entries(E.places).map(([k, n]) => ['place:' + k, n])) }); if (NAMES[t]) return choose(NAMES[t]); if (t === 'counter') return choose(E.counters); if (t === 'place') return choose(E.places); if (t === 'button') return choose(E.buttons);
    if (THINGS.includes(t)) return with2(parts.things(t === 'tech' ? 'techs' : t, value, (v) => { set(v); redraw(); }, { any: d !== undefined || may ? (d ? name(t, d) : '—') : '', many: !['unit', 'house', 'tech'].includes(t) }));
    if (t === 'yesno') { const s = parts.pick({ ...(d === undefined || d === null ? { '': '—' } : {}), true: 'yes', false: 'no', ...(big ? {} : { '=': 'Formula…' }) }, value === undefined ? (d === undefined || d === null ? '' : String(d)) : String(value), (v) => { if (v === '=') { set({ fx: '' }); redraw(); } else set(v === '' || v === String(d) ? undefined : v === 'true'); }); return with2(s); }
    if (t === 'text') { if (big && !isFx(value)) return with2(parts.txt(value, (v, again) => { set(v === '' ? undefined : v); if (again) redraw(); }, { most: 300, ph: d || '' })); const L = E.lang; return with2(line(value, set, { ph: d === undefined ? '…' : ph, cls: '.g-words', words: true, write: (v) => (v === undefined ? '' : isFx(v) ? '=' + v.fx : typeof v === 'object' ? v[L] ?? v.en ?? '' : String(v)), read: (s) => (s.startsWith('=') ? { fx: s.slice(1).trim() } : s === '' ? undefined : value && typeof value === 'object' && !isFx(value) ? (value = { ...value, [L]: s }) : s) })); }
    if (t === 'f') return line(value, (v) => set(v === undefined ? undefined : { fx: asCode(v) }), { ph: 'one => …' }); if (t === 'target') return line(value === undefined ? undefined : { fx: String(value) }, (v) => set(v === undefined ? undefined : asCode(v)), { ph: Object.keys(E.vars)[0] || 'name' }); return line(value, set, { ph });
  }
  return { control, line, isFx };
}
