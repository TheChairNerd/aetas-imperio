// Two pieces that every screen over a match has: the wheel of the year, and the map that stands on its corner.
import { GROUND, GOODS } from './sketch.js';
import { el } from './dom.js';
import { TEAM_CSS } from '../view/shared.js';
import { T, K } from '../sim/map.js';
import { SEASONS, WARMTH } from '../sim/data.js';
import { truceLeft } from '../sim/sim.js';

/** How long nobody can attack: a truce without an end that is known says only that there is one. */
export const peaceText = (S) => { const s = truceLeft(S); return Number.isFinite(s) ? `Truce · ${Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0')}` : 'Truce'; };

/** What the seasons are called in this land. */
export const seasonsOf = (S) => (S.winter === 'none' ? WARMTH : SEASONS);

/** The wheel of the year with its hand: { ring, turn() }. */
export function seasonRing(S) {
  const ring = el('span', { html: '<svg class="ring" viewBox="0 0 44 44"><g fill="none" stroke-width="5.5"><circle cx="22" cy="22" r="17" stroke="#0006" stroke-width="8"/></g><g class="arcs" fill="none" stroke-width="5.5"></g><path class="hand" d="M22 22V5" stroke="#fff3cf" stroke-width="2.4" stroke-linecap="round"/><circle cx="22" cy="22" r="3.4" fill="#f3e0ad"/></svg>', style: { lineHeight: 0 } });
  const COL = S.winter === 'none' ? ['#7fbf55', '#ecc548', '#c9a83c', '#8cc7a4'] : ['#7fbf55', '#ecc548', '#d87b2e', '#b9d6ec'], arcs = ring.querySelector('.arcs'), hand = ring.querySelector('.hand'); let a = 0; S.cal.len.forEach((l, i) => { const b = a + l / S.cal.year * 6.28318, p = (t) => `${(22 + 17 * Math.sin(t)).toFixed(2)} ${(22 - 17 * Math.cos(t)).toFixed(2)}`, path = document.createElementNS('http://www.w3.org/2000/svg', 'path'); path.setAttribute('d', `M${p(a + 0.03)}A17 17 0 ${b - a > 3.14 ? 1 : 0} 1 ${p(b - 0.03)}`); path.setAttribute('stroke', COL[i]); arcs.append(path); a = b; });
  return { ring, turn() { hand.setAttribute('transform', `rotate(${(S.tick % S.cal.year) / S.cal.year * 360} 22 22)`); } };
}

/**
 * The map: { chart, pings, draw(tiny) }. A finger on it jumps there; order(x, y, add) hears the right button, done() a finger that lifts.
 * radar: what the player's Radars have found (radar.js). own: whose buildings stay on the map also out of sight. tiny: a small canvas that shows the same.
 */
export function createChart({ S, view, own = -1, order = null, done = null, radar = null, /* takes the spot for itself: true */ mark = null }) {
  const chart = el('canvas', { width: S.N, height: S.N }), cg = chart.getContext('2d', { willReadFrequently: true }) /* the page draws it itself: it never waits for the graphics card */, base = new ImageData(S.N, S.N), pix = new ImageData(S.N, S.N), pings = []; let groundAt = -999, groundIce = null, mapping = false;
  function ground() { const winter = S.frozen; for (let i = 0; i < S.N * S.N; i++) { let c = GOODS[S.nodeK[i]] || GROUND[S.terrain[i]]; if (winter && ![K.STONE, K.SILVER, K.FISH].includes(S.nodeK[i])) c = S.terrain[i] === T.RIVER || S.terrain[i] === T.REEDS ? [176, 208, 226] : [c[0] * 0.45 + 122, c[1] * 0.45 + 128, c[2] * 0.45 + 138]; base.data[i * 4] = c[0]; base.data[i * 4 + 1] = c[1]; base.data[i * 4 + 2] = c[2]; base.data[i * 4 + 3] = 255; } }
  const spot = (e) => { const r = chart.getBoundingClientRect(), k = chart.offsetWidth, x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; return { x: Math.min(S.N, Math.max(0, ((x + y) * 0.70711 / k + 0.5) * S.N)), y: Math.min(S.N, Math.max(0, ((y - x) * 0.70711 / k + 0.5) * S.N)) }; };
  chart.addEventListener('pointerdown', (e) => { e.stopPropagation(); chart.setPointerCapture(e.pointerId); const p = spot(e); if (e.button !== 2 && mark?.(p.x, p.y)) return; if (e.button === 2) { order?.(p.x, p.y, e.shiftKey); return; } mapping = true; view.eye.jump(p.x, p.y); }); chart.addEventListener('pointermove', (e) => { if (mapping) { const p = spot(e); view.eye.jump(p.x, p.y); } }); for (const t of ['pointerup', 'pointercancel']) chart.addEventListener(t, () => { if (mapping) done?.(); mapping = false; }); chart.addEventListener('contextmenu', (e) => e.preventDefault());
  function draw(tiny = null) {
    if (S.tick - groundAt > 60 || groundIce !== S.frozen) { ground(); groundAt = S.tick; groundIce = S.frozen; } const N = S.N, a = pix.data, b = base.data, v = view.sight; for (let i = 0; i < N * N; i++) { const k = v[i] > 200 ? 1 : v[i] > 60 ? 0.52 : 0.09, j = i * 4; a[j] = b[j] * k; a[j + 1] = b[j + 1] * k; a[j + 2] = b[j + 2] * k; a[j + 3] = 255; } cg.putImageData(pix, 0, 0);
    const big = N / 96; for (const e of S.ents) { if (e.hp <= 0 || e.in || e.type === 'field') continue; if (!view.sees(e) && !(!e.unit && view.wasSeen(e.x, e.y) && e.p === own)) continue; cg.fillStyle = e.p === -2 ? '#ff4a35' : e.p < 0 ? '#e8dcc0' : TEAM_CSS[(S.players[e.p]?.hue ?? e.p) % 16]; if (e.unit) { const s = (e.cls === 'beast' ? 1.2 : 1.9) * big; cg.fillRect(e.x - s / 2, e.y - s / 2, s, s); } else cg.fillRect(e.tx, e.ty, Math.max(1.4 * big, e.size), Math.max(1.4 * big, e.size)); }
    radar?.draw(cg, big);
    for (const r of S.relics) { if (r.in || !view.seen(r.x, r.y)) continue; const s = 2.4 * big; cg.fillStyle = '#fff6c8'; cg.strokeStyle = '#7a4a08'; cg.lineWidth = 0.7 * big; cg.beginPath(); cg.moveTo(r.x, r.y - s); cg.lineTo(r.x + s, r.y); cg.lineTo(r.x, r.y + s); cg.lineTo(r.x - s, r.y); cg.closePath(); cg.fill(); cg.stroke(); }
    if (S.rule.hold) { cg.strokeStyle = '#ffd98a'; cg.lineWidth = 1.2 * big; cg.beginPath(); cg.arc(N / 2, N / 2, 5.5, 0, 7); cg.stroke(); }
    if (view.places) for (const s of view.places.spots) { const c = s.held >= 0 ? S.players.find((p) => p.team === s.held) : null; cg.strokeStyle = '#1b120a'; cg.lineWidth = 2.2 * big; cg.beginPath(); cg.arc(s.x, s.y, Math.max(3, s.r), 0, 7); cg.stroke(); cg.strokeStyle = c ? TEAM_CSS[(c.hue ?? c.id) % 16] : s.held === -2 ? '#ff5a45' : '#ffe6b0'; cg.lineWidth = 1.3 * big; cg.stroke(); }
    const q = [[0, 0], [innerWidth, 0], [innerWidth, innerHeight], [0, innerHeight]].map(([x, y]) => view.eye.ground(x, y)).filter(Boolean); if (q.length === 4) { cg.strokeStyle = '#fff'; cg.lineWidth = 1.1 * big; cg.beginPath(); q.forEach((p, i) => (i ? cg.lineTo(p.x, p.y) : cg.moveTo(p.x, p.y))); cg.closePath(); cg.stroke(); }
    for (const q of S.poison) { cg.fillStyle = '#9ccf3a66'; cg.beginPath(); cg.arc(q.x, q.y, q.r, 0, 7); cg.fill(); } for (const m of S.nukes) { const beat = 0.5 + 0.5 * Math.sin(performance.now() * 0.009); cg.fillStyle = `rgba(255,40,20,${0.18 + beat * 0.25})`; cg.strokeStyle = '#ff5a45'; cg.lineWidth = 1.6 * big; cg.beginPath(); cg.arc(m.x, m.y, m.r, 0, 7); cg.fill(); cg.stroke(); }
    for (const e of S.ents) if (e.aim && e.hp > 0) { const u = (performance.now() * 0.0016) % 1; cg.strokeStyle = '#ffb020'; cg.lineWidth = 2 * big; cg.globalAlpha = 1 - u; cg.beginPath(); cg.arc(e.x, e.y, (2 + u * 9) * big, 0, 7); cg.stroke(); cg.globalAlpha = 1; cg.fillStyle = '#ff3b1f'; cg.beginPath(); cg.arc(e.x, e.y, 1.9 * big, 0, 7); cg.fill(); }
    const t = performance.now(); for (let i = pings.length - 1; i >= 0; i--) { const p = pings[i], u = (t - p.at) / 3200; if (u > 1) { pings.splice(i, 1); continue; } cg.strokeStyle = p.c; cg.globalAlpha = 1 - u; cg.lineWidth = 1.8 * big; cg.beginPath(); cg.arc(p.x, p.y, (2 + ((u * 3) % 1) * 9) * big, 0, 7); cg.stroke(); cg.globalAlpha = 1; }
    if (tiny) { const g = tiny.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(chart, 0, 0, tiny.width, tiny.height); }
  }
  return { chart, pings, draw };
}
