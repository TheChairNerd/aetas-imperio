// When a realm has lost. Nobody should have to search the whole land for the last villager: whoever has nothing left to begin again with has lost at once,
// and whoever loses the last Town Center has two minutes to raise another one. Until then everybody sees where that realm's people are (P.last), and
// the clock stands still only while a new Town Center is really growing. Tales decide for themselves (tale.js).
import { UNITS, BUILDINGS, TPS } from './data.js';
import { costOf, canPay, soldier, stat } from './sim.js';

/** Seconds to raise a new Town Center, and how long wanderers may look for a place before that clock begins. */
export const LAST = 120, ROAM = 300;

/** What every realm still has, counted in one go through everybody. */
function census(S) {
  const all = S.players.map(() => ({ folk: 0, seat: 0, site: -1, comes: 0, any: 0, army: 0, trade: 0, works: 0, market: 0, king: 0 }));
  for (const e of S.ents) {
    const q = e.p >= 0 && e.hp > 0 ? all[e.p] : null; if (!q) continue; if (e.unit ? e.cls !== 'beast' : !BUILDINGS[e.type].wall && !BUILDINGS[e.type].track) q.any++;
    if (e.unit) { if (e.cls === 'folk') q.folk++; else if (e.type === 'regent') q.king++; else if (e.cls === 'cart' || e.type === 'fishboat') q.trade++; else if (soldier(e)) q.army++; continue; }
    if (e.type === 'hall') { if (!e.done) q.site = Math.max(q.site, e.progress); else { q.seat++; if (e.queue.some((t) => UNITS[t.type]?.cls === 'folk')) q.comes++; } }
    if (e.done && BUILDINGS[e.type].drop) q.works++; if (e.done && e.type === 'market') q.market++;
  } return all;
}
/** What a realm lacks to go on: 'hall' = no Town Center, 'folk' = nobody left to work and no food for anybody new, '' = nothing. */
const lack = (S, P, q) => (!q.seat ? 'hall' : !q.folk && !q.comes && !canPay(P, costOf(S, P.id, 'settler')) ? 'folk' : '');
/** Whether anything at all could still help: goods, a place to bring goods to, traders, soldiers, or a friend. */
function hope(S, P, q, why) {
  if (q.army || q.trade || S.players.some((o) => o !== P && o.alive && o.team === P.team)) return true;
  if (why === 'folk') return q.market > 0 && P.res.some((v, i) => i && v >= 100);
  return q.site >= 0 || q.works > 0 || q.market > 0 || canPay(P, costOf(S, P.id, 'hall')) || canPay(P, costOf(S, P.id, 'sawpit'));
}
export function fall(S, P, why) { P.alive = false; P.last = null; S.events.push({ k: 'defeat', p: P.id, why }); for (const e of S.ents) if (e.p === P.id) e.hp = 0; }

/** Once a second: who has fallen, and whose last clock runs. */
export function falls(S) {
  const all = census(S);
  for (const P of S.players) {
    if (!P.alive) continue; const q = all[P.id]; if (q.seat) P.sat = true; if (S.crown && !q.king) { fall(S, P, 'king'); continue; } const U = S.rule.usual; /* a game type of somebody's own says itself what counts */ if (U && !U.halls) { if (U.people && !q.any) fall(S, P, 'gone'); continue; } if (!q.folk && !q.seat) { fall(S, P, 'gone'); continue; }
    const settled = P.sat || S.wander, why = settled ? lack(S, P, q) : '';      // a land of the editor may begin without a Town Center: there nobody has to have one
    if (!why) { if (P.last) { P.last = null; S.events.push({ k: 'risen', p: P.id }); } continue; }
    if (!hope(S, P, q, why)) { fall(S, P, 'lost'); continue; } if (!P.sat && S.tick < ROAM * TPS) continue;
    if (!P.last) { P.last = { why, left: LAST, site: q.site }; S.events.push({ k: 'last', p: P.id, why, secs: LAST }); continue; }
    P.last.why = why; if (why === 'hall' && q.site > P.last.site && P.last.site >= 0) { P.last.site = q.site; continue; } P.last.site = q.site; if (--P.last.left <= 0) fall(S, P, 'clock');
  }
}

// ── the annals: what the picture at the end of a match is drawn from ──
/** Every so many steps one line for everybody; when there are too many lines, every second one goes and they are taken half as often. */
const EVERY = 300, MOST = 128, MARKS = 260, KEEP = { charter: 'age', beacon: 'wonder', defeat: 'fell', last: 'last', launch: 'nuke', govern: 'line' };
export const KINDS = ['score', 'goods', 'army', 'folk', 'kills'];
export const annals = (S) => ({ every: EVERY, at: [], rows: S.players.map(() => KINDS.map(() => [])), marks: [] });
/** worth(S, p): the score, as the list of players shows it. */
export function record(S, worth) {
  const A = S.annals; if (!A) return; if (S.events.length && A.marks.length < MARKS) for (const e of S.events) { const k = KEEP[e.k]; if (!k || !(e.p >= 0) || (k === 'line' && (e.calm || !S.tick))) continue; A.marks.push({ t: S.tick, k, p: e.p, v: e.charter || e.line || 0 }); } if (S.tick % A.every && !S.over) return; if (A.at.at(-1) === S.tick) return;
  const n = S.players.map(() => [0, 0]); for (const e of S.ents) { const q = e.unit && e.p >= 0 && e.hp > 0 ? n[e.p] : null; if (!q) continue; if (e.cls === 'folk') q[1]++; else if (soldier(e)) { const c = UNITS[e.type].cost; q[0] += c[0] + c[1] + c[2] + c[3]; } }
  A.at.push(S.tick); S.players.forEach((P, i) => { const v = [P.alive ? worth(S, i) : A.rows[i][0].at(-1) || 0, P.tally.gathered, n[i][0] / 10, n[i][1], P.tally.killed + P.tally.razed]; v.forEach((x, k) => A.rows[i][k].push(Math.round(x))); });
  if (A.at.length >= MOST) { const half = (l) => l.filter((_, i) => i % 2 === 0); A.at = half(A.at); A.rows = A.rows.map((r) => r.map(half)); A.every *= 2; }
}
