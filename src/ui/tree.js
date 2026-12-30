// The tech tree: every building with all it trains and teaches, age by age, for one realm. In a match it also shows what is done, what can be had now and what is still missing.
import { el, clear, press, icon, cost } from './dom.js';
import { UNITS, BUILDINGS, TECHS, CHARTERS, REALMS, PROOF } from '../sim/data.js';
import { why, costOf } from '../sim/sim.js';
import { inAge } from '../sim/later.js';
import { lineOf } from '../sim/state.js';
import { TEAM } from '../view/shared.js';
import { lookOf } from '../view/troops.js';
import { TABS, CHARTER_NOTE, TECH_ICON, note, matchups, reason, riseOf, a } from './words.js';

const HEADS = ['The town', 'The army', 'Walls and towers'], NUM = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
/** How many improvements lie before this one. */
const steps = (id) => { let n = 1; for (let t = TECHS[id]; t?.needs && TECHS[t.needs]?.unit === t.unit; t = TECHS[t.needs]) n++; return n; };

/** All that a realm can ever have, sorted by building and age. */
export function treeOf(realm, last = 8) {
  const mine = (d) => d && (!d.only || d.only.includes(realm)) && (!d.ownOf || d.ownOf === realm) && (d.charter || 1) <= last;
  return TABS.map(([, list], n) => ({ head: HEADS[n], rows: list.filter((b) => mine(BUILDINGS[b])).map((b) => {
    const B = BUILDINGS[b], cells = CHARTERS.map(() => []); for (const t of B.trains || []) { const id = t === 'own' ? 'own_' + realm : t; if (mine(UNITS[id])) cells[UNITS[id].charter || 1].push({ id, unit: true }); }
    for (const id of B.techs || []) if (id === 'charter') continue; else if (mine(TECHS[id]) && (!riseOf(id) || mine(UNITS[riseOf(id)]))) cells[TECHS[id].charter || 1].push({ id }); return { id: b, charter: B.charter || 1, after: B.after, tech: B.tech, cells };
  }) }));
}

/** opts: { over, pictures, sound, S, seat, realm, tint, before(look): Promise } */
export function showTree({ over, pictures, sound, S = null, seat = 0, realm, tint = 0, last = 8, before = null, realms = null }) {
  const P = S?.players[seat]; if (P) { realm = P.realm; tint = seat; last = S.last || 8; } const hue = TEAM[tint % 16];
  return over('Tech tree', (shut) => {
    const box = el('div.tree'), foot = el('div.told'), R = REALMS[realm], line = P?.line || lineOf(realm), ageName = (e, c) => inAge(e, c, line), state = (id) => { if (!S) return ''; const w = why(S, seat, id); return !w ? '.now' : w.done ? '.done' : w.busy ? '.busy' : w.never ? '.gone' : ''; };
    const naming = (it, c) => (it.unit ? ageName(UNITS[it.id], c) : BUILDINGS[it.id] ? ageName(BUILDINGS[it.id], c) : it.id === 'lore' ? R.lore.name : TECHS[it.id].name);
    function tell(it, c, tile) {
      box.querySelectorAll('.on').forEach((e) => e.classList.remove('on')); tile?.classList.add('on'); const d = UNITS[it.id] || BUILDINGS[it.id] || TECHS[it.id], w = S ? why(S, seat, it.id) : null, B = BUILDINGS[it.id], needs = [B && (d.charter || 1) > 1 ? CHARTERS[d.charter].name : '', d.after ? BUILDINGS[d.after].name : '', d.needs ? TECHS[d.needs].name : '', d.tech ? TECHS[d.tech].name : ''].filter(Boolean), text = it.id === 'lore' ? R.lore.note : note(it.id) + (it.unit ? matchups(it.id) : '');
      const price = S && !w?.never ? costOf(S, seat, it.id) : d.cost, say = S ? (w?.done ? 'Already yours.' : w?.busy ? 'Being worked on.' : w?.never ? 'Its time is over.' : !w ? 'You can have it now.' : reason(S, seat, it.id) || (w.charter ? `Comes with the ${CHARTERS[w.charter].name}.` : '')) : needs.length ? 'Needs: ' + needs.join(', ') : '';
      clear(foot).append(el('div', el('b.fell', naming(it, c)), ' ', price ? cost(price) : '', d.time ? el('span.time', icon('clock'), `${d.time} s`) : ''), el('div', text, say ? el('i', ' ' + say) : ''));
    }
    const shot = (get) => { const im = el('img', { alt: '', draggable: false }); im.look = get; return im; }, unitPic = (id, tier, c) => shot(() => pictures?.unit(id, hue, lookOf(id, tier, c)));
    function tile(it, c) {
      const rise = !it.unit && (riseOf(it.id) || (it.id === 'elite' ? 'own_' + realm : null)), face = it.unit ? unitPic(it.id, 0, c) : rise ? unitPic(rise, it.id === 'elite' ? 1 : steps(it.id), c) : icon(TECH_ICON[it.id] || 'book'), b = el('button.tile' + (it.unit ? '.unit' : rise ? '.unit.rise' : '') + state(it.id), el('span.face', face), el('small', naming(it, c)));
      press(b, () => { sound?.ui('tap'); tell(it, c, b); }); b.style.touchAction = 'pan-x pan-y'; return b;
    }
    const ages = CHARTERS.map((c, i) => [c, i]).filter(([c, i]) => c && i <= last), grid = el('div.grid', { style: { gridTemplateColumns: `var(--first) repeat(${ages.length}, minmax(var(--least), auto))` } }, el('div.corner', R.name), ages.map(([c, i]) => { const h = press(el('button.age' + (P && P.charter === i ? '.here' : '')), () => { box.querySelectorAll('.on').forEach((e) => e.classList.remove('on')); clear(foot).append(el('div', el('b.fell', c.name), ' ', c.cost ? cost(c.cost) : ''), el('div', CHARTER_NOTE[i] || 'Where every realm begins.', i > 1 ? el('i', ` Wants two different ones of these: ${(PROOF[i - 1] || []).filter((t) => BUILDINGS[t]).map((t) => BUILDINGS[t].name).join(', ')}.`) : '')); }); h.append(el('b', NUM[i]), c.name); h.style.touchAction = 'pan-x pan-y'; return h; }));
    for (const part of treeOf(realm, last)) {
      grid.append(el('div.part', el('span', part.head)));
      for (const r of part.rows) {
        const it = { id: r.id }, from = r.charter, have = P?.has[r.id], b = el('button.house' + (have ? '.done' : state(r.id)), el('span.face', shot(() => pictures?.house(r.id, realm, tint, P ? Math.max(P.charter, from) : Math.max(from, Math.min(4, last)), line))), el('span', el('b', ageName(BUILDINGS[r.id], P?.charter || 1)), el('small', r.after ? `after ${a(BUILDINGS[r.after].name)}` : r.tech ? `study ${TECHS[r.tech].name}` : `from age ${NUM[from]}`)));
        press(b, () => { sound?.ui('tap'); tell(it, P?.charter || from, b); }); b.style.touchAction = 'pan-x pan-y'; grid.append(b); for (const [, c] of ages) grid.append(el('div.cell' + (c < from ? '.before' : '') + (P && P.charter === c ? '.here' : ''), r.cells[c].map((x) => tile(x, c))));
      }
    }
    // Pictures are taken only when their row comes into sight.
    const watch = new IntersectionObserver((L) => { for (const v of L) if (v.isIntersecting) { watch.unobserve(v.target); Promise.resolve(v.target.look()).then((u) => { if (u) v.target.src = u; }).catch(() => {}); } }, { root: box, rootMargin: '160px' }), ready = before ? before(R.look) : Promise.resolve();
    ready.finally(() => grid.querySelectorAll('img').forEach((i) => watch.observe(i))); box.append(grid);
    if (P && P.charter > 1) requestAnimationFrame(() => { const h = box.querySelector('.age.here'), first = box.querySelector('.corner'); if (h) box.scrollLeft += h.getBoundingClientRect().left - first.getBoundingClientRect().right - 28; });      // open at one's own age, a little of the one before in sight
    foot.append(el('div', S ? el('span', el('i.key.done'), 'yours  ', el('i.key.now'), 'can be had now  ', el('i.key'), 'later') : 'Every building with all it trains and teaches, age by age.'), el('div', 'Tap anything to read about it.'));
    return el('div.treepage', realms && !S ? realms(realm, (id) => { shut(); showTree({ over, pictures, sound, realm: id, tint, last, before, realms }); }) : '', box, foot, press(el('button.long.gold', icon('ok'), 'Done'), () => { sound?.ui('tap'); shut(); }));
  });
}
