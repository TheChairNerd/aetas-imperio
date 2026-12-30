// The controls of the workshop: every kind of value the rules language knows (src/sim/own.js) has one here, and conditions and actions are put together from them.
// Nothing in this file knows a single rule: what a condition or an action asks for stands in the tables MEASURES, TRIGGERS and ACTIONS.
import { el, clear, icon } from '../ui/dom.js';
import { MEASURES, SIGNS, KEYS, TRADES, ACTIONS, GOODS, SEASONS, GROUPS, LIMITS, members, wordsOf } from '../sim/own.js';
import { UNITS, BUILDINGS, TECHS, CHARTERS } from '../sim/data.js';
import { tongue, tr } from '../ui/tongue.js';
import { KINDS, clock } from './tell.js';

export const GOOD = { food: 'food', wood: 'wood', stone: 'stone', gold: 'gold' }, SEASON = { spring: 'spring', summer: 'summer', autumn: 'autumn', winter: 'winter' };
export const PEOPLE = { me: 'for me', side: 'for my side', allies: 'for my allies', foes: 'for all my enemies', foe: 'for the strongest enemy', rival: 'for the other one', all: 'for everybody', horde: 'for the horde' }, OWNER = { me: 'of me', side: 'of my side', allies: 'of my allies', foes: 'of all my enemies', foe: 'of the strongest enemy', rival: 'of the other one', all: 'of everybody', horde: 'of the horde' }, SPOT = { home: 'at home', here: 'on the spot', middle: 'in the middle', edge: 'at the edge of the land', foe: 'at the strongest enemy’s home' }, COUNTS = ['tech', 'holds', 'units', 'buildings', 'relics', 'kills', 'razed', 'lost'];
/** The tables of the language say everything exactly; in a sentence made of choosers shorter words read better. */
export const WHEN = { start: 'the match begins', every: 'again and again, every', at: 'once, after', true: 'this becomes true:', kill: 'I kill', raze: 'I destroy', lose: 'I lose', train: 'I train', build: 'I finish', study: 'I learn', age: 'I reach a new age', season: 'this season begins:', fall: 'an enemy is out of the match', relic: 'I bring a relic home', take: 'my side takes', leave: 'my side loses' };
export const WHAT = { goods: 'goods in store', gathered: 'goods gathered so far', units: 'units', buildings: 'buildings', kills: 'enemies killed', razed: 'enemy buildings destroyed', lost: 'own losses', age: 'the age', tech: 'the study', techs: 'number of studies', relics: 'relics at home', score: 'the score', holds: 'places held', counter: 'the counter', alive: 'players still in the match', income: 'income of the last season', debt: 'debts', lent: 'gold lent to others', time: 'the time since the beginning', year: 'the year', season: 'the season', chance: 'by chance, in' };
export const DEED = { add: 'add to', set: 'set', goods: 'give goods', units: 'units appear:', house: 'a building appears:', age: 'go to the age', tech: 'learn for free', say: 'say', boost: 'make stronger or weaker', heal: 'heal', strike: 'a bomb falls:', reveal: 'show the whole land', truce: 'truce', ban: 'take away', allow: 'allow again', fall: 'this one has lost', win: 'this side has won' };
export const RUNS = { player: 'for every player', side: 'once for every side', match: 'once for the whole match' };
export const AGES = (first = '') => ({ ...(first ? { '': first } : {}), ...Object.fromEntries(CHARTERS.map((c, i) => [i, c?.name]).filter(([, n]) => n)) });
export const said = (T) => Object.fromEntries(Object.entries(T).map(([k, d]) => [k, d.say || d]));
/** The name of a unit, building, study or group, in the language that is on. */
export const nameOf = (k) => (KINDS[k] ? KINDS[k][tongue() === 'es' ? 1 : 0] : k === 'economy' ? tr('the economy') : tr((UNITS[k] || BUILDINGS[k] || TECHS[k])?.name || String(k)));
export const tap = (e, f) => { e.type ||= 'button'; e.addEventListener('click', (v) => { v.stopPropagation(); if (!e.disabled) f(v); }); return e; };
export const small = (ic, title, f, cls = '') => tap(el('button.w-small' + cls, { title, 'aria-label': title }, icon(ic)), f);

/** doc(): the type that is being made. touch(again): something has changed; again: the page has to be drawn anew. over(title, make): a sheet above everything. */
export function createParts({ doc, touch, over }) {
  const put = (o, k, again = false) => (v) => { if (v === undefined || v === '' || (Array.isArray(v) && !v.length)) delete o[k]; else o[k] = v; touch(again); };

  /** One of several. */
  function pick(options, value, set, cls = '') { const s = el('select.w-pick' + cls, Object.entries(options).map(([k, t]) => el('option', { value: k, selected: String(value ?? '') === k }, t))); s.addEventListener('change', () => set(s.value)); return s; }
  const check = (text, value, set) => { const i = el('input', { type: 'checkbox', checked: !!value }); i.addEventListener('change', () => set(i.checked)); return el('label.w-check', i, el('span', text)); };
  /** A number. Empty is allowed when none is given. */
  function numb(value, set, { lo = -LIMITS.big, hi = LIMITS.big, cls = '', ph = '', or = undefined, title = '' } = {}) {
    const i = el('input.w-num' + cls, { type: 'text', inputMode: lo < 0 ? 'text' : 'decimal', value: value ?? '', placeholder: ph, title, autocomplete: 'off', size: 5 }), fit = () => { i.style.width = Math.max(2.6, Math.min(8, (i.value || ph).length * 0.62 + 1.4)) + 'em'; }; fit();
    i.addEventListener('input', () => { fit(); const t = i.value.trim().replace(',', '.'); if (t === '') { set(or); i.classList.remove('odd'); return; } const v = +t, ok = Number.isFinite(v) && v >= lo && v <= hi; i.classList.toggle('odd', !ok); if (ok) set(v); }); i.addEventListener('blur', () => { if (i.classList.contains('odd')) { const v = +i.value.replace(',', '.'); const w = Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : value ?? or ?? ''; i.value = w; i.classList.remove('odd'); set(w === '' ? or : w); fit(); } }); return i;
  }
  /** A time: 90, or 1:30. */
  function secs(value, set, { ph = '', or = undefined } = {}) {
    const say = (v) => (v == null ? '' : v < 60 ? String(v) : clock(v)), i = el('input.w-num.time', { type: 'text', value: say(value), placeholder: ph, autocomplete: 'off', title: 'Seconds, or minutes and seconds: 90 or 1:30' }), unit = el('small.w-unit'), read = () => { const m = /^(\d+):(\d{1,2})$/.exec(i.value.trim()); return m ? +m[1] * 60 + +m[2] : /^\d+$/.test(i.value.trim()) ? +i.value : i.value.trim() === '' ? null : NaN; }, tell = () => { const v = read(); unit.textContent = v == null ? '' : i.value.includes(':') ? 'minutes' : 'seconds'; };
    i.addEventListener('input', () => { const v = read(), ok = v == null || (v >= 1 && v <= LIMITS.secs); i.classList.toggle('odd', !ok); tell(); if (v == null) set(or); else if (ok) set(v); }); tell(); return el('span.w-time', i, unit);
  }
  /** A text, in one language or in both. */
  function txt(value, set, { most = 160, ph = '', long = false } = {}) {
    const box = el('span.w-text' + (long ? '.long2' : '')), both = value && typeof value === 'object', now = both ? { en: value.en || '', es: value.es || '' } : value || '';
    const line = (v, f, lang) => { const i = el(long ? 'textarea.w-in' : 'input.w-in', { value: v, maxLength: most, placeholder: ph, rows: 2, spellcheck: false, autocomplete: 'off', lang: lang || tongue() }); if (!long) i.type = 'text'; i.addEventListener('input', () => f(i.value)); return i; };
    if (both) { for (const l of ['en', 'es']) box.append(el('span.w-lang', el('i', l), line(now[l], (v) => { now[l] = v; set({ ...now }); }, l), l === 'es' ? small('minus', 'One language is enough', () => { set(now[tongue()] || now.en || now.es, true); }) : '')); }
    else box.append(line(now, (v) => set(v)), tap(el('button.w-small.w-tongue', { title: 'Write it in both languages' }, 'EN·ES'), () => { set(tongue() === 'es' ? { en: '', es: now } : { en: now, es: '' }, true); })); return box;
  }

  // ── units, buildings, studies ──
  const shown = (k) => !UNITS[k]?.hero || true, age = (d) => d.charter || 1;
  function heads(kind) {
    const one = kind === 'unit' || kind === 'house', unit = ['units', 'unit', 'things', 'any', 'boost'].includes(kind), house = ['houses', 'house', 'things', 'any', 'boost'].includes(kind), tech = ['techs', 'any'].includes(kind), out = [], groups = Object.keys(GROUPS).filter((g) => (one ? g === 'unique' && unit : members(g).some((m) => (unit && m in UNITS) || (house && m in BUILDINGS))));
    if (kind === 'boost') out.push(['The whole economy', ['economy']]); if (groups.length) out.push([one ? 'Of each people' : 'Whole kinds', groups]); const by = (T, ok) => Object.keys(T).filter((k) => shown(k) && ok(T[k], k)).sort((a, b) => age(T[a]) - age(T[b]));
    if (unit) { out.push(['Units', by(UNITS, (d) => !d.ownOf && !d.hero && d.cls !== 'beast')], ['Animals', by(UNITS, (d) => d.cls === 'beast')], ['Heroes', by(UNITS, (d) => d.hero)]); if (!one) out.push(['Unique units', by(UNITS, (d) => !!d.ownOf)]); }
    if (house) out.push(['Buildings', by(BUILDINGS, (d) => !(one && d.track))]); if (tech) out.push(['Studies', by(TECHS, () => true)]); return out.filter(([, l]) => l.length);
  }
  /** A button with the names on it; it opens the list. many: several may be chosen. any: what stands there while nothing is chosen. */
  function things(kind, value, set, { many = !['unit', 'house'].includes(kind), any = '' } = {}) {
    const now = value == null ? [] : [].concat(value), b = el('button.w-things', now.length ? now.slice(0, 4).map((k) => el('span.w-name', nameOf(k))) : el('span.w-none', any || 'Choose…'), now.length > 4 ? el('span.w-none', `+${now.length - 4}`) : '', icon('down')); return tap(b, () => open());
    function open() {
      const has = new Set(now); over(many ? 'Choose one or several' : 'Choose one', (shut) => {
        const list = el('div.w-list'), find = el('input.w-in.w-find', { type: 'text', placeholder: 'Search…', autocomplete: 'off' }), plain = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), end = () => { const l = [...has]; set(l.length ? (many && l.length > 1 ? l : l[0]) : undefined); shut(); };
        const draw = () => { clear(list); const q = plain(find.value.trim()); for (const [head, l] of heads(kind)) { const fit = l.filter((k) => !q || plain(nameOf(k)).includes(q) || k.includes(q)); if (!fit.length) continue; list.append(el('h4', head), el('div.w-chips', fit.map((k) => { const d = UNITS[k] || BUILDINGS[k] || TECHS[k], c = el('button.w-chip' + (has.has(k) ? '.on' : ''), { title: GROUPS[k] ? GROUPS[k][0] : d?.note || '' }, el('span', nameOf(k)), d?.charter > 1 ? el('i', { title: CHARTERS[d.charter]?.name }, String(d.charter)) : ''); return tap(c, () => { if (many) { if (has.has(k)) has.delete(k); else has.add(k); c.classList.toggle('on', has.has(k)); } else { has.clear(); has.add(k); end(); } }); }))); } };
        find.addEventListener('input', draw); draw(); return el('div.w-choose', find, list, el('div.row.w-foot', any ? tap(el('button.long', any), () => { has.clear(); end(); }) : '', many ? tap(el('button.long.gold', icon('ok'), 'Done'), end) : ''));
      });
    }
  }

  // ── what the type itself has ──
  const mark = (T) => Object.fromEntries((T || []).map((x) => [x.id, wordsOf(x.name, tongue()) || x.id]));
  const newId = (l, base) => { const used = new Set((l || []).map((x) => x.id)); let n = base; for (let i = 2; used.has(n); i++) n = base + i; return n; };
  /** There is always something to choose: the first counter or place comes by itself. */
  const firstCounter = () => { const D = doc(); if (!D.counters?.length) D.counters = [{ id: 'points', name: { en: 'Points', es: 'Puntos' }, of: 'side' }]; return D.counters[0].id; }, firstPlace = () => { const D = doc(); if (!D.places?.length) D.places = [{ id: 'hill', name: { en: 'Hill', es: 'Colina' }, at: 'middle', r: 5, look: 'flag' }]; return D.places[0].id; };
  const who = (o, k, ctx, any = 'me', names = PEOPLE) => { const l = Object.entries(names).filter(([q]) => (ctx.match ? ['all', 'horde'].includes(q) : q !== 'rival' || ctx.rival) && (q !== 'horde' || ctx.horde)); return pick(Object.fromEntries(l), o[k] ?? (ctx.match ? 'all' : any), (v) => put(o, k)(v === any && !ctx.match ? undefined : v), '.who2'); };
  const spot = (o, k, ctx, any = 'home') => pick({ ...Object.fromEntries(Object.entries(SPOT).filter(([q]) => (q !== 'here' || ctx.here) && (!ctx.match || !['home', 'foe'].includes(q)))), ...Object.fromEntries((doc().places || []).map((p) => ['place:' + p.id, wordsOf(p.name, tongue())])) }, o[k] ?? (ctx.match ? 'middle' : any), put(o, k));

  /** What is counted: the measure m and its parts. more: with times and plus, where a number could stand. */
  function measure(m, ctx, more = false) {
    const d = MEASURES[m.what], L = Object.fromEntries(Object.entries(MEASURES).filter(([k, q]) => (!q.credit || doc().economy?.credit || k === m.what) && !(more && k === 'chance') && !(ctx.end && q.match)).map(([k]) => [k, WHAT[k]])), out = [pick(L, m.what, (v) => { const n = blankMeasure(v); for (const k of ['of', 'place', 'who', 'times', 'plus']) delete m[k]; Object.assign(m, n); if (!more && !ctx.end) { delete m.than; delete m.is; m.n = first(v); } touch(true); }, '.what2')];
    if (d.of) out.push(d.of === 'good' ? pick({ ...GOOD, all: 'all goods' }, m.of, put(m, 'of')) : d.of === 'counter' ? pick(mark(doc().counters), m.of, put(m, 'of', true)) : things(d.of.replace('?', ''), m.of, put(m, 'of', true), { any: d.of.endsWith('?') ? 'any' : '' })); if (d.place && doc().places?.length) out.push(pick({ '': m.what === 'holds' ? 'any place' : 'anywhere', ...mark(doc().places) }, m.place ?? '', put(m, 'place')));
    if (!d.match && !ctx.end && !(m.what === 'counter' && doc().counters?.find((c) => c.id === m.of)?.of === 'match')) out.push(who(m, 'who', { ...ctx, horde: ['units', 'kills', 'lost'].includes(m.what) }, 'me', OWNER)); if (more) out.push(el('small', '×'), numb(m.times, put(m, 'times'), { ph: '1' }), el('small', '+'), numb(m.plus, put(m, 'plus'), { ph: '0' })); return out;
  }
  const blankMeasure = (what) => ({ what, ...(what === 'goods' ? { of: 'gold' } : what === 'counter' ? { of: firstCounter() } : what === 'tech' ? { of: 'fletch1' } : what === 'units' ? { of: 'soldiers' } : {}) }), first = (what) => (COUNTS.includes(what) ? 1 : { time: 300, year: 2, season: 4, chance: 50, age: 3, goods: 500, score: 1000, counter: 10, alive: 1 }[what] ?? 100);
  /** A number, or something that is counted. */
  function amount(o, k, ctx, { ph = '1', lo } = {}) {
    const v = o[k], counted = v && typeof v === 'object'; return el('span.w-amount' + (counted ? '.counted' : ''), ...(counted ? measure(v, ctx, true) : [numb(v, put(o, k), { ph, lo })]), small(counted ? 'no' : 'scales', counted ? 'A fixed number again' : 'Count something instead of a fixed number', () => { if (counted) o[k] = 1; else { if (ctx.places || doc().places?.length) o[k] = { what: 'holds' }; else o[k] = blankMeasure('units'); } touch(true); }, '.w-swap'));
  }

  // ── conditions ──
  function condition(c, ctx, drop) {
    const d = MEASURES[c.what], out = measure(c, ctx), num = !c.than; if (c.what === 'tech') out.push(pick({ yes: 'is known', no: 'is not known' }, c.is === '=' || c.is === '<' ? 'no' : 'yes', (v) => { if (v === 'no') { c.is = '='; c.n = 0; } else { delete c.is; c.n = 1; } touch(); }));
    else if (c.what === 'chance') out.push(numb(c.n, put(c, 'n'), { lo: 0, hi: 100 }), el('small', '%'));
    else if (c.what === 'season') out.push(pick({ '=': 'is', '!=': 'is not' }, c.is === '!=' ? '!=' : '=', (v) => { c.is = v; touch(); }), pick(Object.fromEntries(SEASONS.map((s, i) => [i + 1, s])), c.n, (v) => { c.is ||= '='; c.n = +v; touch(); }));
    else {
      out.push(pick(SIGNS, c.is || '>=', (v) => put(c, 'is')(v === '>=' ? undefined : v), '.is2')); if (num) out.push(c.what === 'time' ? secs(c.n, put(c, 'n')) : c.what === 'age' ? pick(AGES(), c.n, (v) => { c.n = +v; touch(); }) : numb(c.n, put(c, 'n'))); else out.push(el('span.w-amount.counted', ...measure(c.than, ctx, true)));
      if (!['time', 'year'].includes(c.what)) out.push(small(num ? 'scales' : 'no', num ? 'Compare it with something that is counted' : 'A fixed number again', () => { if (num) { c.than = { what: c.what, ...(c.of ? { of: c.of } : {}), who: ctx.match ? 'all' : 'foe' }; delete c.n; } else { c.n = first(c.what); delete c.than; } touch(true); }, '.w-swap'));
    }
    if (d && drop) out.push(drop); return out;
  }
  /** Several conditions, joined by “and” or by “or”. */
  function conditions(o, k, ctx, { word = 'if', deep = 0, need = false } = {}) {
    const l = o[k] || [], rows = l.map((c, i) => {
      const out = small('no', 'Take it away', () => { l.splice(i, 1); if (!l.length && !need) delete o[k]; touch(true); }, '.w-out'), first2 = el('b.w-word', i ? (deep % 2 ? 'or' : 'and') : word), turn = deep < 2 ? tap(el('button.w-small.w-or', { title: 'Another way that is enough as well' }, 'or…'), () => { l[i] = { any: [c, blankCondition(ctx)] }; touch(true); }) : '', not = deep < 2 ? tap(el('button.w-small.w-or' + (c.not ? '.on' : ''), { title: 'The contrary' }, 'not'), () => { l[i] = c.not ? c.not : { not: c }; touch(true); }) : '';
      if (c.any) return el('div.w-if.box', first2, el('div.w-any', conditions(c, 'any', ctx, { word: '', deep: deep + 1, need: true })), out); const q = c.not || c; return el('div.w-if', first2, c.not ? el('b.w-not', 'not') : '', ...(q.any ? [el('div.w-any', conditions(q, 'any', ctx, { word: '', deep: deep + 2, need: true }))] : condition(q, ctx)), el('span.w-tools', turn, not, out));
    });
    return el('div.w-ifs', rows, l.length < LIMITS.ifs ? tap(el('button.w-add', icon('plus'), deep % 2 ? 'or' : l.length ? 'and' : 'Only if…'), () => { (o[k] ||= []).push(blankCondition(ctx)); touch(true); }) : '');
  }
  const blankCondition = (ctx) => (ctx.match ? { what: 'time', n: 300 } : doc().places?.length ? { what: 'holds', n: 1 } : doc().counters?.length ? { what: 'counter', of: doc().counters[0].id, n: doc().counters[0].goal || 10 } : { what: 'units', of: 'soldiers', n: 5 });

  // ── actions ──
  const blankAction = (what) => ({ do: what, ...({ add: () => ({ counter: firstCounter(), n: 1 }), set: () => ({ counter: firstCounter(), n: 0 }), goods: () => ({ gold: 100 }), units: () => ({ of: 'hewer', n: 3 }), house: () => ({ of: 'tower' }), age: () => ({}), tech: () => ({ of: 'fletch1' }), say: () => ({ text: { en: '', es: '' }, who: 'all' }), boost: () => ({ of: 'soldiers', key: 'atk', mul: 1.5, secs: 60 }), heal: () => ({ of: 'units', part: 0.5 }), strike: () => ({ kind: 'thermo', at: 'foe' }), reveal: () => ({ secs: 30 }), truce: () => ({ on: false }), ban: () => ({ of: 'walls' }), allow: () => ({ of: 'walls' }), fall: () => ({}), win: () => ({}) }[what]?.() || {}) });
  function action(a, ctx, drop) {
    const D = ACTIONS[a.do], c = { ...ctx, horde: ['units', 'boost', 'heal'].includes(a.do) }, out = [pick(DEED, a.do, (v) => { for (const k of Object.keys(a)) delete a[k]; Object.assign(a, blankAction(v)); touch(true); }, '.do2')], cnt = a.counter && doc().counters?.find((q) => q.id === a.counter);
    for (const [k, kind] of Object.entries(D)) {
      if (k === 'say') continue; const s = put(a, k);
      switch (kind) {
        case 'counter': out.push(pick(mark(doc().counters), a[k], put(a, k, true))); break; case 'n': out.push(el('small', a.do === 'add' ? '+' : '='), amount(a, k, ctx)); break;
        case 'n?': if (GOODS.includes(k)) out.push(el('span.w-good', icon(k), amount(a, k, ctx, { ph: '0' }))); else if (a.do === 'age') out.push(pick(AGES('the next one'), a.n ?? '', (v) => s(v === '' ? undefined : +v))); else out.push(el('small', '×'), amount(a, k, ctx, { lo: 1 })); break;
        case 'unit': case 'house': out.push(things(kind, a[k], put(a, k, true))); break; case 'techs': case 'any': out.push(things(kind, a[k], put(a, k, true))); break; case 'things?': out.push(things('things', a[k], put(a, k, true), { any: 'everything' })); break;
        case 'boost': out.push(things('boost', a[k], (v) => { const eco = (q) => [].concat(q || []).includes('economy'), was = eco(a[k]); a[k] = eco(v) ? 'economy' : v ?? 'soldiers'; if (eco(a[k]) !== was) { a.key = eco(a[k]) ? 'gold' : 'atk'; delete a.add; a.mul ??= 1.5; } touch(true); })); break; case 'key': out.push(pick(a.of === 'economy' ? Object.fromEntries(Object.entries(TRADES).map(([q, [t]]) => [q, t])) : KEYS, a[k], put(a, k, true))); break;
        case 'number?': if (k === 'add' && (a.of === 'economy' || ['cost', 'time'].includes(a.key))) break; if (k === 'part') out.push(pick({ 0.1: '10%', 0.25: '25%', 0.5: '50%', 1: '100%' }, a.part ?? 1, (v) => s(+v))); else out.push(el('small', k === 'mul' ? '×' : '+'), numb(a[k], s, { ph: k === 'mul' ? '1' : '0' })); break;
        case 'at?': out.push(spot(a, k, c, a.do === 'strike' ? 'foe' : a.who === 'horde' ? 'edge' : 'home')); break; case 'secs': case 'secs?': out.push(el('small', 'for'), secs(a[k], s, { ph: kind.endsWith('?') ? '∞' : '' })); break; case 'text': case 'text?': out.push(txt(a[k], (v, again) => { put(a, k, again)(v); }, { most: k === 'how' ? 100 : 160, ph: k === 'how' ? 'Words for the end' : 'What do they read?' })); break;
        case 'flag': out.push(pick({ yes: 'a truce begins', no: 'the truce is over' }, a[k] ? 'yes' : 'no', (v) => { a[k] = v === 'yes'; touch(); })); break; case 'flag?': out.push(check('and they march on the strongest enemy', a[k], (v) => s(v || undefined))); break; case 'mood?': out.push(pick({ '': 'as news', good: 'as good news', bad: 'as a warning' }, a[k] ?? '', s)); break; case 'kind?': out.push(pick({ thermo: 'thermobaric bomb', nuke: 'nuclear bomb' }, a[k] || 'thermo', s)); break;
        case 'who?': if (cnt?.of === 'match') break; out.push(who(a, k, c, cnt?.of === 'side' ? 'side' : 'me')); break; default:
      }
    }
    return el('div.w-do', ...out, drop);
  }
  function actions(o, ctx) { const l = (o.do ||= []); return el('div.w-dos', el('b.w-word', 'then'), el('div', l.map((a, i) => action(a, ctx, el('span.w-tools', i ? small('arrow', 'Earlier', () => { l.splice(i - 1, 0, l.splice(i, 1)[0]); touch(true); }, '.w-up') : '', small('no', 'Take it away', () => { l.splice(i, 1); touch(true); }, '.w-out')))), l.length < LIMITS.dos ? tap(el('button.w-add', icon('plus'), 'and this as well'), () => { l.push(blankAction(l.length ? 'say' : 'add')); touch(true); }) : '')); }

  return { put, pick, check, numb, secs, txt, things, measure, amount, condition, conditions, action, actions, blankCondition, blankAction, blankMeasure, newId, mark, firstPlace, firstCounter };
}
