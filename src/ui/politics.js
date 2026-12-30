// The window where a realm chooses its government: three cards, each with its names through the ages, what its buildings can do in the Space Age, and its missile.
import { el, clear, press, icon, cost } from './dom.js';
import { LINES, KINDS, lineName, whyNot, REVOLT, NUKES } from '../sim/state.js';
import { TPS } from '../sim/data.js';
import { canPay } from '../sim/sim.js';

export const POWER = { fly: ['lift', 'Flies'], mend: ['plus', 'Mends itself'], hide: ['bunker', 'Goes underground'] };

export function createPolitics({ S, me, g, live, pictures, sound }) {
  const P = S.players[me], last = S.tale ? 8 : S.last || 8 /* in the campaign the choice goes on into later chapters */; let box = null, sure = '', sign = '';
  const shut = () => { box?.remove(); box = null; sure = ''; };
  function card(k) {
    const L = LINES[k], now = Math.max(6, P.charter), mine = P.chose && P.line === k, w = whyNot(S, me, k), free = !P.chose, next = P.revolt && P.next === k, im = (t) => { const i = el('img', { alt: '', draggable: false }); pictures.house(t, P.realm, P.hue ?? me, now, k).then((u) => { if (u) i.src = u; }); return i; }, [ic, word] = POWER[L.power];
    const press2 = (b, f) => press(b, () => { sound?.ui('tap'); f(); }), take = () => { g.govern(k); sound?.ui('grand'); shut(); }; let foot; if (mine || next) foot = el('p.own', next ? `Takes over in ${Math.ceil((P.revolt - S.tick) / TPS)} seconds` : 'Your government'); else if (free) foot = press2(el('button.long' + (P.line === k ? '.gold' : ''), 'Choose'), take); else if (w) foot = el('p.own', w.once ? 'One revolution in every age is enough' : w.air ? 'First land all your ships' : w.busy ? 'One revolution at a time' : 'Not yet');
    else foot = press2(el('button.long' + (sure === k ? '.nay' : ''), { disabled: !canPay(P, REVOLT.cost) }, sure === k ? 'Sure?' : 'Revolution ', sure === k ? '' : cost(REVOLT.cost, P.res)), () => { if (sure === k) take(); else { sure = k; draw(); } });
    return el('section' + (mine ? '.on' : ''), el('div.pics', im('hall'), im('cottage')), el('h3', lineName(k, now)), el('small.way', [6, 7, 8].filter((a) => a <= last).map((a, i) => [i ? ' › ' : '', el(a === now ? 'b' : 'span', L.names[a])]).flat()), last > 7 ? el('p', icon(ic), el('b', ` ${word} `), el('i', 'from the Space Age on. '), L.can, ' ', el('span.but', L.but)) : '', last > 6 ? el('p', icon('nuke'), el('b', ` ${NUKES[k].name}. `), NUKES[k].note + '.') : '', foot);
  }
  function draw() {
    if (!box) return; clear(box).append(el('div.head', el('h2', P.chose ? 'Your government' : 'Choose a government'), press(el('button.btn', { 'aria-label': 'Close' }, icon('no')), shut)), el('p.lead', P.chose ? `Another line takes a revolution: ${REVOLT.time} seconds in which nobody works and nothing is trained, once in every age.` : 'The first choice costs nothing. Until you choose, your people live under the one that is lit.'), el('div.three', KINDS.map(card)));
  }
  return {
    shut, get shown() { return !!box; },
    open() { if (P.charter < 6 || (S.last || 8) < 6) return; if (box) { shut(); return; } box = el('div.states.parch'); box.style.pointerEvents = 'auto'; for (const t of ['pointerdown', 'wheel']) box.addEventListener(t, (e) => e.stopPropagation()); live.append(box); sign = ''; this.update(); },
    /** Keeps up with what happens while it is open. */
    update() { if (!box) return; const s = [P.charter, P.line, P.chose, P.next, P.turned, P.revolt ? Math.ceil((P.revolt - S.tick) / TPS) : 0, canPay(P, REVOLT.cost), sure].join(); if (s === sign) return; sign = s; draw(); },
  };
}
