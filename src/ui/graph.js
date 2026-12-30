// The match as a picture: one line for every realm, in its colour, from the first minute to the last. Drawn from the annals (S.annals, src/sim/fall.js).
// The names below are the key, the table and the buttons in one: they show the value where the finger is, and a tap brings one realm to the front.
import { el, clear, press } from './dom.js';
import { TEAM_CSS } from '../view/shared.js';
import { TPS } from '../sim/data.js';
import { KINDS } from '../sim/fall.js';

const TABS = [['score', 'Score'], ['goods', 'Goods gathered'], ['army', 'Army strength'], ['folk', 'Villagers'], ['kills', 'Victories']], ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'], NS = 'http://www.w3.org/2000/svg';
const svg = (tag, at = {}, ...kids) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(at)) e.setAttribute(k, v); for (const q of kids) if (q != null) e.append(q); return e; };
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, short = (v) => (v >= 1e6 ? +(v / 1e6).toFixed(1) + 'M' : v >= 1e4 ? +(v / 1e3).toFixed(v < 1e5 ? 1 : 0) + 'k' : String(v));
/** The next round number for so many lines across: 1, 2 or 5 with noughts. */
export function round(most, lines) { const raw = Math.max(1, most) / lines, p = 10 ** Math.floor(Math.log10(raw)), q = raw / p; return Math.max(1, (q <= 1 ? 1 : q <= 2 ? 2 : q <= 5 ? 5 : 10) * p); }
/** Which of the lines a moment belongs to: the last one that had been written by then. */
export const rowAt = (at, tick) => { let a = 0, b = at.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (at[m] <= tick) a = m; else b = m - 1; } return a; };

/** Whose numbers must stay unknown: while a friend of a fallen player still fights, that player learns no more about the others than their score. */
export const veiled = (S, seat, p) => !S.over && seat >= 0 && S.players[p].team !== S.players[seat].team && S.players.some((q) => q.alive && q.team === S.players[seat].team);

export function createGraph(S, seat = -1) {
  const A = S.annals; if (!A || A.at.length < 2) return ''; let tab = 0, pick = -1, spot = -1, W = 0, H = 0;
  const realms = S.players.map((p) => ({ p, css: TEAM_CSS[p.id % 16], end: A.marks.find((m) => m.k === 'fell' && m.p === p.id)?.t ?? Infinity })), last = A.at.length - 1, span = Math.max(1, A.at[last] - A.at[0]), L = 44, R = 14, T = 14, B = 24;
  const tabs = el('div.pick.mini.gtabs', TABS.map(([, name], i) => press(el('button', name), () => { tab = i; draw(); }))), board = el('div.board'), when = el('span.gtime'), key = el('div.gkey'), chips = realms.map((r) => { const v = el('b', ''), c = press(el('button', { type: 'button' }, el('i', { style: { background: r.css } }), el('span', r.p.name), v), () => { pick = pick === r.p.id ? -1 : r.p.id; draw(); }); key.append(c); return { c, v }; });
  const box = el('div.graph', el('div.over', tabs, when), board, key, el('p.signs', el('span', el('u.roman', 'I'), 'new age'), el('span', el('u.star', '★'), 'Wonder'), el('span', el('u.nuke', '▲'), 'nuclear strike'), el('span', el('u.fell', '×'), 'realm fallen')));
  const dark = (r) => tab > 0 && veiled(S, seat, r.p.id), row = (id) => A.rows[id][KINDS.indexOf(TABS[tab][0])], x = (t) => L + (t - A.at[0]) / span * (W - L - R); let top = 1; const y = (v) => H - B - v / top * (H - T - B);
  /** How far the line of a realm goes: up to its fall. */
  const until = (r) => { let n = last; while (n > 0 && A.at[n] > r.end) n--; return Math.min(last, r.end < Infinity ? n + 1 : n); };
  function values() { const i = spot < 0 ? last : spot; when.textContent = mmss(A.at[i] / TPS); realms.forEach((r, k) => { chips[k].v.textContent = dark(r) || i > until(r) ? '–' : short(row(r.p.id)[i]); }); }
  function point(e) { const q = board.getBoundingClientRect(), t = A.at[0] + (e.clientX - q.left - L) / (W - L - R) * span; let i = rowAt(A.at, t); if (i < last && t - A.at[i] > A.at[i + 1] - t) i++; if (i !== spot) { spot = i; cross(); values(); } }
  const line = svg('g', { class: 'cross' }); function cross() { clear(line); if (spot < 0) return; const X = x(A.at[spot]); line.append(svg('line', { x1: X, x2: X, y1: T, y2: H - B })); for (const r of realms) if (!dark(r) && spot <= until(r) && (pick < 0 || pick === r.p.id)) line.append(svg('circle', { cx: X, cy: y(row(r.p.id)[spot]), r: 4.5, fill: r.css })); }
  function draw() {
    if (!W) return; [...tabs.children].forEach((b, i) => b.classList.toggle('on', i === tab)); chips.forEach(({ c }, k) => c.classList.toggle('faint', pick >= 0 && pick !== realms[k].p.id)); clear(board); const most = Math.max(1, ...realms.map((r) => (dark(r) ? 0 : Math.max(...row(r.p.id))))), step = round(most, H > 190 ? 4 : 3); top = Math.ceil(most / step) * step;
    const s = svg('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}` }); for (let v = 0; v <= top; v += step) s.append(svg('line', { class: v ? 'grid' : 'base', x1: L, x2: W - R, y1: y(v), y2: y(v) }), svg('text', { x: L - 7, y: y(v) + 4, 'text-anchor': 'end' }, short(v)));
    const secs = span / TPS, every = [15, 30, 60, 120, 300, 600, 900, 1800, 3600].find((q) => secs / q <= Math.max(2, W / 90)) || 7200; for (let t = Math.ceil(A.at[0] / TPS / every) * every; t * TPS <= A.at[last]; t += every) s.append(svg('text', { x: x(t * TPS), y: H - 7, 'text-anchor': 'middle' }, mmss(t)));
    const order = realms.filter((r) => !dark(r)).sort((a, b) => (a.p.id === pick) - (b.p.id === pick) || (a.p.id === seat) - (b.p.id === seat)); for (const r of order) { const l = row(r.p.id), n = until(r), dim = pick >= 0 && pick !== r.p.id; s.append(svg('path', { class: dim ? 'way-dim' : pick === r.p.id ? 'way-lit' : 'way', d: l.slice(0, n + 1).map((v, i) => `${i ? 'L' : 'M'}${x(A.at[i]).toFixed(1)} ${y(v).toFixed(1)}`).join(''), stroke: r.css })); }
    // What happened: for the realm that is in front, or for all of them when they are few; falls, Wonders and nukes always.
    for (const m of A.marks) { const r = realms[m.p]; if (!r || dark(r) || (pick >= 0 && m.p !== pick) || (m.k === 'age' && pick < 0 && realms.length > 4) || !['age', 'wonder', 'nuke', 'fell'].includes(m.k)) continue; const X = x(Math.min(m.t, A.at[last])), i = rowAt(A.at, m.t), l = row(m.p), a = l[i], b = l[Math.min(last, i + 1)], w = i < last ? (m.t - A.at[i]) / (A.at[i + 1] - A.at[i]) : 0, Y = y(a + (b - a) * Math.min(1, Math.max(0, w)));
      if (m.k === 'age') s.append(svg('circle', { class: 'age', cx: X, cy: Y, r: 8.5, stroke: r.css }), svg('text', { class: 'roman', x: X, y: Y + 3.5, 'text-anchor': 'middle' }, ROMAN[m.v] || '')); else s.append(svg('text', { class: m.k, x: X, y: Y + (m.k === 'fell' ? 7 : 6), 'text-anchor': 'middle', fill: m.k === 'fell' ? r.css : '#ffd76a' }, m.k === 'wonder' ? '★' : m.k === 'nuke' ? '▲' : '×')); }
    s.append(line); board.append(s); cross(); values();
  }
  const fit = () => { const w = Math.round(board.clientWidth), h = Math.round(Math.max(130, Math.min(260, w * 0.42, innerHeight * 0.42))); if (!w || (w === W && h === H)) return; W = w; H = h; board.style.height = h + 'px'; draw(); }; new ResizeObserver(fit).observe(board);
  board.addEventListener('pointerdown', point); board.addEventListener('pointermove', point); board.addEventListener('pointerleave', () => { spot = -1; cross(); values(); }); return box;
}
