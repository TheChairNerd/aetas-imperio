// What the program of a game type asks and shows during a match: a question with yes and no, or with a slider, and a small window with lines and buttons. Both lie in the match
// itself (S.own.ask, S.own.panel), so every device agrees on them; what somebody answers goes the way of every order.
import './ownask.css';
import { el, clear, press, icon } from './dom.js';
import { wordsOf } from '../sim/own.js';
import { TPS } from '../sim/data.js';
import { tongue, onTongue } from './tongue.js';

const mine = { 'data-own': 'yes' }, round = (v) => String(Math.round(v * 100) / 100);
/** send(order): to the match. head: the sign and the name of the type. Answers with { ask, win, update(), end() }. */
export function createOwnAsk({ S, me, send, sound, sign = 'star' }) {
  const ask = el('div.askcard.parch', { hidden: true }), win = el('div.ownwin.parch', { hidden: true }), w = (t) => wordsOf(t, tongue()); let shown = null, print = '', shut = matchMedia('(max-width: 900px), (max-height: 480px)').matches, wrote = '', bar = null, off = onTongue(() => { print = wrote = ''; shown = null; }); const answered = new Set();
  function question(q, more) {
    shown = q.id; clear(ask); const num = q.least !== undefined, say = (v) => { answered.add(q.id); send({ k: 'reply', id: q.id, v }); sound?.ui(v === null || v === false ? 'tap' : 'set'); update(); }, step = num ? q.by || 1 : 0; let slider = null; if (num) { const n = el('b', mine, round(q.least)); slider = el('input', { type: 'range', min: q.least, max: q.most, step, value: q.least, 'aria-label': w(q.text) }); const look = () => { n.textContent = round(+slider.value); }, move = (d) => { slider.value = +slider.value + d; look(); sound?.ui('tap'); }; slider.addEventListener('input', look); slider.addEventListener('pointerdown', (e) => e.stopPropagation()); ask.append(el('p', mine, w(q.text)), el('div.asknum', press(el('button.btn', { title: 'less' }, icon('minus')), () => move(-step)), slider, press(el('button.btn', { title: 'more' }, icon('plus')), () => move(step)), n)); } else ask.append(el('p', mine, w(q.text)));
    bar = el('i'); ask.append(el('div.askrow', press(el('button.long.gold', icon('ok'), 'Yes'), () => say(num ? +slider.value : true)), press(el('button.long', icon('no'), 'No'), () => say(num ? null : false)), more ? el('small', `${more} more`) : ''), el('div.askbar', bar)); ask.hidden = false; sound?.ui('bell');
  }
  function paint(p) { clear(win); win.classList.toggle('shut', shut); win.append(press(el('button.ownhead', { type: 'button' }, icon(sign), el('b', mine, w(p.title)), icon(shut ? 'down' : 'up')), () => { shut = !shut; wrote = ''; sound?.ui('tap'); update(); })); if (!shut) win.append(el('div.ownlines', mine, p.l.map((l, i) => el('div', el('span', w(l.text)), l.button ? press(el('button.long', w(l.button)), () => { send({ k: 'row', i }); sound?.ui('tap'); }) : '')))); win.hidden = false; }
  let spans = new Map(); function update() {
    if (me < 0 || !S.own.ask) return; const l = S.over || !S.players[me].alive ? [] : S.own.ask.filter((q) => q.p === me && !answered.has(q.id)), q = l[0]; if (!q) { if (!ask.hidden) { ask.hidden = true; shown = null; } } else { const key = `${q.id}:${l.length}`; if (shown !== q.id || (key !== print && !ask.contains(document.activeElement))) question(q, l.length - 1); print = key; if (!spans.has(q.id)) spans.set(q.id, Math.max(1, q.end - S.tick)); bar.style.width = Math.max(0, Math.min(100, (q.end - S.tick) / spans.get(q.id) * 100)).toFixed(1) + '%'; ask.classList.toggle('soon', q.end - S.tick < 5 * TPS); }
    const p = S.over ? null : S.own.panel[me]; if (!p) { if (!win.hidden) win.hidden = true; wrote = ''; } else { const key = JSON.stringify(p) + shut; if (key !== wrote) { wrote = key; paint(p); } }
  }
  update(); return { ask, win, update, end() { off(); ask.remove(); win.remove(); } };
}
