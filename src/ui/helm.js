// The hand of whoever runs the place, beside a match they watch: help for one player (at first the weakest person), bombs out of the clear sky,
// the clock, and a last word. The orders go to the referee (link.rule), who only takes them from an arbiter.
import { el, clear, press, icon } from './dom.js';
import { CHARTERS } from '../sim/data.js';
import { score } from '../sim/sim.js';
import { ARMY } from './cheats.js';

const HELP = 10;
export function createHelm({ S, g, link, css, sound, close }) {
  const box = el('div.helm.oak'); box.style.display = 'none'; let pet = 0, quiet = false, sure = '', sureAt = 0, sign = '';
  /** Who needs it most: of the people who still play the one with the fewest points, of the computers only when nobody else is there. */
  const weakest = () => S.players.filter((p) => p.alive).sort((a, b) => !!a.ai - !!b.ai || score(S, a.id) - score(S, b.id))[0]?.id ?? 0, rule = (what, more = {}) => { link.rule({ what, p: pet, ...(quiet ? { hush: true } : {}), ...more }); sound?.ui('set'); };
  const chip = (ic, text, f, on = false, cls = '') => press(el('button.btn.lab' + (on ? '.on' : '') + cls, icon(ic), el('span', text)), () => { sound?.ui('tap'); f(); draw(true); });
  /** What cannot be taken back asks once more. */
  const twice = (k, ic, text, f) => { const on = sure === k + pet && performance.now() - sureAt < 4000; return chip(ic, on ? 'Really?' : text, () => { if (on) { sure = ''; f(); } else { sure = k + pet; sureAt = performance.now(); setTimeout(() => draw(true), 4100); } }, false, on ? '.stopit' : ''); };
  function troops() {
    const P = S.players[pet], h = S.ents.find((e) => e.p === pet && e.type === 'hall' && e.hp > 0) || S.ents.find((e) => e.p === pet && !e.unit && e.hp > 0) || S.ents.find((e) => e.p === pet && e.hp > 0); if (!h) return; const list = ARMY[P.charter] || ARMY[4], n = new Map();
    for (let i = 0; i < HELP; i++) { const t = list[i % list.length], k = t === 'own' ? 'own_' + P.realm : t; n.set(k, (n.get(k) || 0) + 1); } [...n].forEach(([type, k], i) => link.rule({ what: 'units', p: pet, type, n: k, x: h.x, y: h.y + (h.size || 1) / 2 + 1, ...(quiet || i ? { hush: true } : {}) })); sound?.ui('set'); g.eye.glide(h.x, h.y + 1);
  }
  function draw(now = false) {
    if (box.style.display === 'none') return; if (!S.players[pet]?.alive) pet = weakest(); const P = S.players[pet], s = [pet, quiet, link.halted, P.quick, P.charter, S.over ? 1 : 0, g.mode, S.players.map((p) => +p.alive).join('')].join(); if (!now && s === sign) return; sign = s; clear(box); const next = P.charter < (S.last || 8) ? CHARTERS[P.charter + 1] : null, low = weakest() === pet, top = box.scrollTop;
    box.append(el('div.headline', el('b', 'Arbiter'), press(el('button.btn.shut', { 'aria-label': 'Close' }, icon('no')), () => { sound?.ui('tap'); close(); })), S.over ? el('small', 'The match is over.') : '');
    if (S.over) return; box.append(el('small', low ? 'Help for the weakest player' : 'Help for'), el('div.row.quick.pets', S.players.filter((p) => p.alive).map((p) => { const b = chip('folk', p.name, () => { pet = p.id; }, p.id === pet); b.firstChild.replaceWith(el('span.dot', { style: { background: css(p.id) } })); return b; })),
      el('div.nine', chip('sack', '+1000 of all', () => rule('goods', { res: -1, n: 1000 })), chip('army', `${HELP} soldiers`, troops), chip('plus', 'Heal everybody', () => rule('heal')), chip('build', 'Finish buildings', () => rule('finish')), chip('clock', 'Fast work', () => rule('quick'), !!P.quick), next ? chip('star', next.name, () => rule('age')) : ''),
      el('div.nine', chip('nuke', 'Nuke', () => { g.quiet = quiet; g.sky('skynuke'); }, g.mode === 'skynuke'), chip('fire', 'Thermobaric bomb', () => { g.quiet = quiet; g.sky('skybomb'); }, g.mode === 'skybomb'), chip(link.halted ? 'play' : 'pause', link.halted ? 'Go on' : 'Stop the clock', () => link.halt(!link.halted), link.halted), twice('win', 'trophy', 'Let them win', () => rule('win')), twice('out', 'raze', 'Out of the match', () => rule('out')),
      chip(quiet ? 'micoff' : 'bell', quiet ? 'Nobody is told of it' : 'Everybody reads of it', () => { quiet = !quiet; }, !quiet))); box.scrollTop = top;
  }
  return { box, draw, open(on) { if (on === (box.style.display !== 'none')) return; box.style.display = on ? '' : 'none'; if (on) { pet = weakest(); draw(true); } }, get isOpen() { return box.style.display !== 'none'; } };
}
