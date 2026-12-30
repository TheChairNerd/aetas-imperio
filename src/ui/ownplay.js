// A match with rules that players have made: its counters and buttons on the screen, its news, the names of its places, and at the beginning what it is about.
// The screen of a player (hud.js) and that of somebody who watches (watch.js) both use this.
import './kinds.css';
import { el, clear, press, icon, ICONS } from './dom.js';
import { createOwn, waits } from './own.js';
import { createOwnAsk } from './ownask.js';
import { ready, wordsOf } from '../sim/own.js';
import { HANDS } from '../sim/sim.js';
import { TPS } from '../sim/data.js';
import { tell } from '../rules/tell.js';
import { TEAM_CSS } from './colours.js';
import { nameOf, plain } from './words.js';
import { tongue, tr } from './tongue.js';

const FREE = 14;
/** me: the player's seat, or -1. put(e): onto the screen. say(text, …): the lines of news. rules(): opens the sheet with everything. */
export function createOwnPlay({ S, me, g, view, live, put, say, sound, rules }) {
  const doc = S.rule.own, w = (t) => wordsOf(t, tongue()), team = me >= 0 ? S.players[me].team : -9, sign = (k, or) => (ICONS.includes(k) ? k : or), css = (p) => TEAM_CSS[(S.players[p]?.hue ?? p) % 16], modeOf = (b) => 'own:' + b.id, button = (m) => (typeof m === 'string' && m.startsWith('own:') ? (doc.screen?.buttons || []).find((b) => modeOf(b) === m) : null), open = () => me >= 0 && S.players[me].alive && !S.over;
  const state = (b) => { const no = open() ? ready(S, me, b, HANDS) : 'never'; return { no, left: no === 'wait' ? waits(S, me, b) : 0 }; }, press1 = (b, at = null) => { g.say({ k: 'rule', b: b.id, ...(at ? { x: at.x, y: at.y } : {}) }); sound?.ui('set'); };
  const part = createOwn({ S, me, doc, state, sound, told: rules, aimed: () => button(g.mode)?.id || null, use(b) { if (b.at !== 'land') { press1(b); return; } g.cancelPlan?.(); g.mode = g.mode === modeOf(b) ? null : modeOf(b); } });
  const asks = doc.code && me >= 0 ? createOwnAsk({ S, me, send: (o) => g.say(o), sound, sign: sign(doc.icon, 'star') }) : null; live.classList.add('owned'); put(part.strip); put(part.powers); if (asks) { put(asks.win); put(asks.ask); } const fit = new ResizeObserver(() => live.style.setProperty('--owns', part.strip.offsetHeight + 'px')); fit.observe(part.strip);

  // ── the names of the places ──
  const box = el('div.placenames'), signs = []; live.prepend(box); for (const s of view.places?.spots || []) { const p = doc.places[s.i]; if (!p.name) continue; const e = el('span', w(p.name)); e.p = p; box.append(e); signs.push([s, e]); }
  function names() { for (const [s, e] of signs) { const q = view.eye.screen(s.x, s.z + (s.look === 'flag' ? 3.9 : s.look === 'fire' ? 2.2 : 0.4), s.y), on = q.ahead && q.x > -60 && q.y > -10 && q.x < innerWidth + 60 && q.y < innerHeight + 30; if (e.hidden === on) e.hidden = !on; if (!on) continue; e.style.transform = `translate(${q.x.toFixed(1)}px, ${q.y.toFixed(1)}px) translate(-50%, -100%)`; if (e.held !== s.held) { e.held = s.held; const c = s.held >= 0 ? S.players.find((p) => p.team === s.held) : null; e.style.setProperty('--of', c ? css(c.id) : s.held === -2 ? '#ff5a45' : '#e8dcc0'); } } }

  // ── what it is about: a card at the beginning, away with a tap ──
  let card = null; function begin() {
    if (S.tick > FREE * TPS || S.over) return; const all = tell(doc, tongue(), tr), lines = ['win', 'lose'].flatMap((k) => all.find((p) => p.key === k)?.lines || []).slice(0, 3); card = put(el('div.goalcard.parch', el('h3', icon(sign(doc.icon, 'star')), w(doc.name)), w(doc.screen?.goal || doc.note) ? el('p', w(doc.screen?.goal || doc.note)) : '', lines.length ? el('ul', lines.map((l) => el('li', l))) : '', el('small', part.strip.children.length ? 'Tap the counters at the top to read all rules.' : 'All rules are in the menu.'))); press(card, () => { card?.remove(); card = null; }); const n = card; setTimeout(() => { n.classList.add('goes'); setTimeout(() => { n.remove(); if (card === n) card = null; }, 700); }, FREE * 1000);
  }
  begin();

  const seldom = new Map(), rare = (k, secs) => { if (S.tick - (seldom.get(k) ?? -1e9) < secs * TPS) return false; seldom.set(k, S.tick); return true; };
  let lastSaid = '';
  return {
    part, rules,
    /** Somebody has pointed at the land while a button was waiting for its place. */
    answer(t) { const b = button(g.mode); if (!b) return false; g.mode = null; if (state(b).no) { sound?.ui('no'); return true; } press1(b, t); return true; },
    /** What a finger is asked for: [heading, words]. */
    ask(m) { const b = button(m); return b ? [w(b.name), w(b.note) || 'Tap the place on the land where it should happen.'] : null; },
    update() { part.update(); asks?.update(); if (S.over && !part.powers.hidden) part.powers.hidden = true; if (card) card.classList.toggle('late', S.tick > FREE * TPS * 0.9); },
    names,
    told(e) {
      const at = e.x != null ? { x: e.x, y: e.y } : null, nm = (p) => S.players[p]?.name || '';
      if (e.w === 'say') { if (e.to && me >= 0 && !e.to.includes(me)) return; const text = w(e.text), key = text + S.tick; if (key === lastSaid) return; lastSaid = key; say(text, { bad: e.mood === 'bad', good: e.mood === 'good', at, ic: sign(doc.icon, 'star'), ms: 8000, big: true }); if (e.mood === 'bad') sound?.ui('alarm'); else if (e.mood === 'good') sound?.ui('grand'); else sound?.ui('bell'); return; }
      if (e.w === 'come') { const horde = e.p === -2, foe = horde || (me >= 0 && S.players[e.p]?.team !== team); if (horde) { if (rare('horde', 8)) { say('The horde is coming!', { bad: true, at, ic: 'skull', ms: 7000, big: true }); sound?.ui('alarm'); } } else if (e.p === me) say(`${e.n} × ${tr(nameOf(S, me, e.type) || plain(e.type))}: they come to help you`, { good: true, at, ic: 'folk' }); else if (me < 0 && !foe) say(`${nm(e.p)} gets help`, { at, p: e.p, ic: 'folk' }); return; }
      if (e.w === 'take') { const p = doc.places[e.place]; if (p?.look === 'none' && !p.name) return; const what = w(p.name) || tr('a place'); if (e.team === -2) { if (me < 0 || S.own.held[e.place][e.spot] === -2) if (rare('fight' + e.place + '.' + e.spot, 20)) say(`There is fighting for ${what}`, { at, ic: 'sword' }); return; } if (e.team < 0) { if (rare('left' + e.place + '.' + e.spot, 15)) say(`Nobody holds ${what} any more`, { at, ic: sign('flag', 'star') }); return; } const ours = e.team === team; say(e.p === me ? `You hold ${what}` : `${nm(e.p)} holds ${what}`, { good: ours, bad: me >= 0 && !ours, at, ic: sign('flag', 'star'), p: me < 0 ? e.p : -1 }); if (ours) sound?.ui('set'); else if (me >= 0) sound?.ui('bell'); return; }
      if (e.w === 'press' && e.p !== me) { const b = (doc.screen?.buttons || []).find((q) => q.id === e.b); if (b && rare('press' + e.p + e.b, 4)) say(`${nm(e.p)}: ${w(b.name)}`, { ic: sign(b.icon, 'star'), at: me < 0 || view.seen(e.x ?? -9, e.y ?? -9) ? at : null, p: me < 0 ? e.p : -1, ms: 4500 }); }
    },
    end() { part.end(); asks?.end(); fit.disconnect(); box.remove(); card?.remove(); },
  };
}
