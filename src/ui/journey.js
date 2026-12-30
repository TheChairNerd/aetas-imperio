// The words under the street: which age stands there, whose land or whose government it is, and six lights to go from one age to the next.
import { el, clear, press } from './dom.js';
import { CHARTERS } from '../sim/data.js';
import { LINES, KINDS, lineName } from '../sim/state.js';
import { STOPS, STREETS, LANDS, sideOf } from '../view/epochs.js';

export function journeyBar(street, sound) {
  const J = street.journey, bar = el('div.ages'), head = el('p.when', { 'aria-live': 'polite' }), note = el('p.note'), picks = el('div.picks', { role: 'group' }), dots = el('div.dots', { role: 'group', 'aria-label': 'Ages' }), tap = (f) => () => { sound?.ui('tap'); f(); };
  const lights = STOPS.map((s, i) => { const b = press(el('button', { title: CHARTERS[s.age].name, 'aria-label': CHARTERS[s.age].name }, el('i')), tap(() => J.go(i))); dots.append(b); return b; });
  const lively = press(el('button.lively', { title: 'With all its motion, or calm' }), tap(() => { street.lively = !street.lively; draw(); })); dots.append(lively); bar.append(head, note, picks, dots); let kind = null;
  function draw() {
    const { stop, street: name } = J.shows, S = STOPS[stop], side = sideOf(name), age = CHARTERS[S.age].name, next = J.next?.revolt;
    clear(head).append(el('b', age), S.kind ? el('span', S.kind === 'land' ? LANDS[side][1] : lineName(side, S.age)) : ''); note.textContent = J.turn?.end ? 'Somebody pressed the button. Back to the beginning.' : J.turn?.revolt || next ? 'Revolution. Nobody works, everybody is right.' : STREETS[name].note;
    const want = S.kind === 'land' ? 'land' : S.kind ? `line${S.age}` : ''; if (want !== kind) { kind = want; clear(picks); picks.setAttribute('aria-label', S.kind === 'land' ? 'Country' : 'Government'); for (const k of S.kind === 'land' ? Object.keys(LANDS) : S.kind ? KINDS : []) { const b = press(el('button.' + k, el('i'), S.kind === 'land' ? LANDS[k][1] : LINES[k].names[S.age]), tap(() => J.pick(k))); b.dataset.k = k; picks.append(b); } }
    const on = J.next && (J.next.revolt || J.next.stop === stop) && !J.turn ? sideOf(J.next.street) : side; for (const b of picks.children) { b.classList.toggle('on', b.dataset.k === on); b.setAttribute('aria-pressed', b.dataset.k === on); }
    lights.forEach((b, i) => { b.classList.toggle('on', i === stop); b.classList.toggle('past', i < stop); if (i === stop) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); }); lively.textContent = street.lively ? 'Motion on' : 'Motion off'; lively.setAttribute('aria-pressed', street.lively);
  }
  street.onchange = draw; draw(); return bar;
}
