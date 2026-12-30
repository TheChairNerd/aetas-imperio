// What a game type that players have made puts on the screen: its counters, and its buttons. The game shows them over a match, and the workshop page in its small picture
// of a match: both give this file a match (S), or something that looks like one. What has to do with the land itself is in src/view/places.js.
import './own.css';
import { el, clear, press, icon, cost, ICONS } from './dom.js';
import { TEAM_CSS } from './colours.js';
import { wordsOf, GOODS } from '../sim/own.js';
import { TPS } from '../sim/data.js';
import { tongue, onTongue } from './tongue.js';

const clock = (v) => `${v < 0 ? '−' : ''}${Math.abs(v) / 60 | 0}:${String(Math.floor(Math.abs(v) % 60)).padStart(2, '0')}`, sign = (k, or) => icon(ICONS.includes(k) ? k : or), plain = (v) => String(Math.round(v * 10) / 10), short = (v) => (Math.abs(v) >= 10000 ? Math.round(v / 1000) + 'k' : plain(v));
/** What a counter says: [{ v, mine, css, name }], the player's own first, then the others, whoever is ahead first. */
export function values(S, me, c) {
  const a = S.own.c[c.id]; if (c.of === 'match') return [{ v: a[0], mine: true, css: '', name: '' }]; const team = me >= 0 ? S.players[me].team : -9, hue = (p) => TEAM_CSS[(p.hue ?? p.id) % 16], seen = new Set(), out = [];
  for (const p of S.players) { if (c.of === 'side') { if (seen.has(p.team)) continue; seen.add(p.team); } const mine = c.of === 'side' ? p.team === team : p.id === me, first = c.of === 'side' && mine ? S.players[me] : p; out.push({ v: a[c.of === 'side' ? p.team : p.id] ?? 0, mine, css: hue(first), name: p.name }); }
  return out.sort((x, y) => y.mine - x.mine || (c.bad ? x.v - y.v : y.v - x.v));
}
/**
 * strip: the counters; powers: the buttons. state(b): { no: what is missing (ready() in src/sim/own.js), left: seconds, uses }. use(b): somebody wants to press it.
 * told(): a tap on the counters, to read the rules. aimed(): the button that waits for its place on the land.
 */
export function createOwn({ S, me, doc, state = () => ({ no: '' }), use = () => {}, told = null, aimed = () => null, sound = null }) {
  const strip = el('div.owns'), powers = el('div.powers'), meters = [], keys = [], w = (t) => wordsOf(t, tongue());
  for (const c of doc.counters || []) {
    if (c.show === 'hide') continue; const name = el('span.mname'), v = el('b.mval'), of = el('small'), bar = el('i.mbar', el('i')), rest = el('span.mrest'), e = el('div.meter', sign(c.icon, c.show === 'clock' ? 'clock' : 'star'), el('span.mtext', name, el('span.mnum', v, of)), rest, bar); meters.push({ c, e, name, v, of, bar, rest }); strip.append(e);
  }
  if (told && doc.name) { strip.title = 'Rules of this match'; press(strip, () => { sound?.ui('tap'); told(); }); }
  if (me >= 0) for (const b of doc.screen?.buttons || []) {
    const name = el('span.pname'), left = el('b.pwait'), price = cost(GOODS.map((g) => b.cost?.[g] || 0)), e = el('button.btn.power', { type: 'button' }, sign(b.icon, 'star'), left, b.cost ? price : '', name), hint = el('div.phint.parch'); press(e, () => { const s = state(b); if (s.no) { sound?.ui('no'); show(k); return; } sound?.ui('tap'); use(b); }, () => show(k)); const k = { b, e, name, left, hint, price }; keys.push(k); powers.append(e);
  }
  /** What a button does and what is missing: for a finger that stays on it, or when it cannot be used yet. */
  let open = null, shut = 0; function show(k) { open?.hint.remove(); clearTimeout(shut); open = k; const b = k.b, s = state(b), why = { cost: 'You cannot pay for it yet.', wait: 'Not ready yet.', times: 'It has been used up.', if: 'Its time has not come yet.', never: '' }[s.no]; clear(k.hint).append(...[el('h3', w(b.name)), b.note ? el('p', w(b.note)) : '', b.at === 'land' ? el('p', 'It asks for a place on the land.') : '', why ? el('p.why', why) : ''].filter(Boolean)); powers.append(k.hint); shut = setTimeout(() => { k.hint.remove(); open = null; }, 4200); }
  const words = () => { for (const m of meters) m.name.textContent = w(m.c.name); for (const k of keys) { k.name.textContent = w(k.b.name); k.e.title = w(k.b.note || k.b.name); k.e.setAttribute('aria-label', w(k.b.name)); } }, off = onTongue(words); words();
  function update() {
    for (const m of meters) {
      const c = m.c, l = values(S, me, c), top = c.goal ?? c.most, f = c.show === 'clock' ? clock : short, mine = l[0]?.mine ? l[0] : null, others = l.filter((q) => !q.mine).slice(0, me < 0 ? 6 : 3), txt = mine ? f(mine.v) : ''; if (m.v.textContent !== txt) m.v.textContent = txt; const goal = top !== undefined && c.show !== 'clock' && mine ? ' / ' + short(top) : ''; if (m.of.textContent !== goal) m.of.textContent = goal;
      const key = others.map((q) => q.css + f(q.v)).join(); if (m.was !== key) { m.was = key; clear(m.rest).append(...others.map((q) => el('i', { style: { color: q.css }, title: q.name }, f(q.v)))); }
      const show = c.show === 'bar' && top; m.bar.hidden = !show; if (show) { const share = (v) => Math.max(0, Math.min(100, v / top * 100)).toFixed(1) + '%', best = others[0]; m.bar.style.setProperty('--mine', mine ? share(mine.v) : share(best?.v || 0)); m.bar.style.setProperty('--ink', (mine || best)?.css || '#e9bd5c'); m.bar.style.setProperty('--best', mine && best ? share(best.v) : '-5%'); m.bar.style.setProperty('--them', best?.css || '#0000'); }
      const low = c.goal !== undefined && mine && (c.bad ? mine.v >= c.goal * 0.8 : false); m.e.classList.toggle('alarm', !!low);
    }
    for (const k of keys) { const s = state(k.b), t = s.no === 'wait' && s.left ? String(Math.ceil(s.left)) : ''; k.e.classList.toggle('off', !!s.no); k.e.classList.toggle('poor', s.no === 'cost'); k.e.classList.toggle('on', aimed() === k.b.id); if (k.left.textContent !== t) k.left.textContent = t; k.e.hidden = s.no === 'times' || s.no === 'never'; k.e.style.setProperty('--gone', s.no === 'wait' && k.b.wait ? `${(s.left / k.b.wait * 100).toFixed(0)}%` : '0%'); }
    powers.hidden = !keys.some((k) => !k.e.hidden);
  }
  update(); return { strip, powers, update, end: off };
}
/** How long until a button can be used again, in seconds. */
export const waits = (S, p, b) => { const u = S.own.press[p]?.[b.id]; return u && b.wait ? Math.max(0, b.wait - (S.tick - u.at) / TPS) : 0; };
