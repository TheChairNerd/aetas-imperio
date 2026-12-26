// The unit tree: what is trained where, what every unit becomes age by age, and who takes over when its time is over. Ages, studies and names come from the rules (src/sim/data.js).
import { el, press, icon } from './dom.js';
import { at } from '../files.js';
import { UNITS, BUILDINGS, TECHS, CHARTERS, REALMS } from '../sim/data.js';
import { TEAM } from '../view/shared.js';
import { lookOf } from '../view/troops.js';

/** Who does the same work once somebody is no longer trained. */
const NEXT = { hewer: 'trooper', warden: 'grenadier', fowler: 'marksman', outrider: 'raider', raider: 'rover', ironrider: 'charger', charger: 'tank', bombard: 'fieldgun', galley: 'ironclad' }, HEIR = new Set(Object.values(NEXT));
const ORDER = ['hall', 'yard', 'butts', 'stable', 'workyard', 'keep', 'airfield', 'harbour', 'market', 'abbey'], HOW = { first: '', study: 'upgrade', grow: 'comes with the age', next: 'new unit' };
const inEra = (d, c) => { let v = d.name; for (const k in d.eras || {}) if (c >= +k) v = d.eras[k]; return v; };

/** Every step of one line: { id, age, tier, name, how }. */
export function stepsOf(id) {
  const out = []; let end = 0; for (let u = id, how = 'first'; u; u = NEXT[u], how = 'next') {
    const U = UNITS[u], from = U.charter || 1, own = u.startsWith('own_') ? 'own' : u; out.push({ id: u, age: from, tier: 0, name: inEra(U, from), how });
    Object.values(TECHS).filter((t) => (t.mods || []).some((m) => m.key === 'tier' && m.on === own)).sort((a, b) => (a.charter || 1) - (b.charter || 1)).forEach((t, i) => out.push({ id: u, age: t.charter || 1, tier: i + 1, name: own === 'own' ? 'Elite' : t.name, how: 'study' }));
    for (const k in U.eras || {}) if (+k > from) out.push({ id: u, age: +k, tier: 0, name: U.eras[k], how: 'grow' }); end = U.until || 8;
  } return { steps: out, end };
}
/** Building by building: the lines that begin there. */
export const linesOf = () => ORDER.map((b) => ({ house: b, lines: (BUILDINGS[b].trains || []).filter((t) => t !== 'own' && !(HEIR.has(t) && (BUILDINGS[b].trains.some((o) => NEXT[o] === t) || b === 'keep'))).map((id) => ({ id, ...stepsOf(id) })), own: (BUILDINGS[b].trains || []).includes('own') }));

export function showLines({ over, pictures, sound }) {
  return over('Unit tree', (shut) => {
    const box = el('div.tree.lines'), hue = TEAM[0], ages = CHARTERS.map((c, i) => [c, i]).filter(([c]) => c), waits = [], shot = (get) => { const im = el('img', { alt: '', draggable: false }); im.look = get; return im; };
    const tile = (s, small) => { const look = lookOf(s.id, s.tier, s.age), d = el('div.step.' + s.how, s.how === 'first' ? '' : el('i.arrow', s.how === 'next' ? '⇢' : '→'), el('span.face', shot(() => pictures?.unit(s.id, hue, look))), el('b', s.name), small || !HOW[s.how] ? '' : el('small', HOW[s.how])); waits.push([d, look, s]); return d; };
    const grid = el('div.grid', { style: { gridTemplateColumns: `var(--first) repeat(${ages.length}, minmax(var(--least), 1fr))` } }, el('div.corner', 'Trained at'), ages.map(([c]) => el('div.age', c.name)));
    for (const { house, lines, own } of linesOf()) {
      const from = BUILDINGS[house].charter || 1, n = lines.length + (own ? 1 : 0); grid.append(el('div.house', { style: { gridRow: `span ${n}` } }, el('span.face', shot(() => pictures?.house(house, 'quenlow', 0, Math.max(from, 4)))), el('span', el('b', BUILDINGS[house].name), el('small', house === 'hall' ? 'from the start' : 'from the ' + CHARTERS[from].name))));
      if (own) { const all = Object.keys(REALMS).filter((r) => UNITS['own_' + r]); grid.append(el('div.cell.void'), el('div.cell.void'), el('div.cell.wide', { style: { gridColumn: 'span 2' } }, el('small.each', 'Every people has one special unit. Each has an elite upgrade in the ' + CHARTERS[4].name + '.'), all.map((r) => { const s = stepsOf('own_' + r).steps[0]; return tile({ ...s, how: 'first' }, true); })), el('div.cell.over', { style: { gridColumn: 'span 4' } }, 'No longer trained')); }
      for (const { steps, end } of lines) for (let a = 1; a <= 8; a++) {
        const here = steps.filter((s) => s.age === a), first = steps[0].age; if (a === end + 1) { grid.append(el('div.cell.over', { style: { gridColumn: `span ${8 - end}` } }, 'No longer trained')); break; }
        const only = a === first && UNITS[steps[0].id].only; grid.append(el('div.cell' + (a < first ? '.void' : here.length ? '' : '.run'), here.map((s) => tile(s)), only ? el('small.each', 'Some peoples only') : ''));
      }
    }
    const watch = new IntersectionObserver((L) => { for (const v of L) if (v.isIntersecting) { watch.unobserve(v.target); Promise.resolve(v.target.look()).then((u) => { if (u) v.target.src = u; }).catch(() => {}); } }, { root: box, rootMargin: '200px' }); grid.querySelectorAll('img').forEach((i) => watch.observe(i)); box.append(grid);
    fetch(at('models/folk.json')).then((r) => r.json()).then(({ figures }) => { for (const [d, look, s] of waits) if (!(look in figures) && !(s.age < 5 && s.id in figures)) { d.classList.add('missing'); d.append(el('small.stand', 'stand-in picture')); } }, () => {});
    return el('div.treepage', box, el('div.told', el('div', el('b', '→ '), 'the same unit gets better, also those you already have.   ', el('b.next', '⇢ '), 'a new unit takes over its work. The old ones you still have go on fighting as they are.')), press(el('button.long.gold', icon('ok'), 'Done'), () => { sound?.ui('tap'); shut(); }));
  });
}
