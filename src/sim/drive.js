// What the computer players go for in a game type that somebody made (own.js). The author can write goals down; where there are none, they are worked out from what
// wins, what loses, and what makes the counters grow. The everyday work stays with ai.js: this file only says what matters more than usual, and where the soldiers belong.
import { UNITS, BUILDINGS, TECHS, TPS } from './data.js';
import { GOODS, members, GROUPS, holds, ready, recount } from './own.js';
import { lists, doneBy } from './lists.js';
import { allowed, soldier, foes, gap, costOf, canPay, ownUnit, why, hidden, HANDS } from './sim.js';

const kinds = (of) => [].concat(of ?? []).flatMap((k) => (k in GROUPS ? members(k) : [k])), known = new WeakMap(), UP = [undefined, '>=', '>', '='], OURS = [undefined, 'me', 'side', 'allies'];
/** What the computers go for in a type: what its author wrote, or what follows from its rules. guessed: nobody wrote it down. */
export function goalsOf(doc) {
  let l = known.get(doc); if (!l) known.set(doc, l = doc.ai?.goals?.length ? doc.ai.goals : guess(lists(doc))); return l;
}
function guess(doc) {
  const out = new Map(), seen = new Set(), add = (g) => { const key = [g.do, g.of, g.place].join('|'), was = out.get(key); if (!was) out.set(key, { weight: 1, guessed: true, ...g }); else { was.weight = Math.max(was.weight, g.weight ?? 1); if (g.n) was.n = Math.max(was.n || 0, g.n); } };
  const whole = (n) => (n > 0 && Number.isFinite(n) ? Math.ceil(n) : undefined), hold = (place, w) => { add({ do: 'hold', ...(place ? { place } : {}), weight: 3 * w }); for (const p of doc.places || []) if (p.by && (!place || p.id === place)) add({ do: 'train', of: p.by, n: 6, weight: 2 * w }); };
  /** What has to grow, so that a condition comes true. */
  const toward = (c, w) => {
    if (!c) return; if (c.any) { for (const q of c.any) toward(q, w * 0.6); return; } if (c.not) return; if (!UP.includes(c.is) || (c.is === '=' && c.n === 0)) { if (['foe', 'foes', 'all', 'rival'].includes(c.who)) { if (c.what === 'units' || c.what === 'alive') add({ do: 'fight', weight: 2 * w }); if (c.what === 'buildings') add({ do: 'storm', ...(c.of ? { of: c.of } : {}), weight: 2 * w }); if (c.what === 'holds') hold(c.place, w); } return; }
    if (!OURS.includes(c.who)) return; const n = whole(c.n);
    switch (c.what) {
      case 'goods': add({ do: 'stock', of: c.of, n, weight: 3 * w }); break; case 'gathered': case 'income': add({ do: 'stock', of: 'all', weight: w }); break; case 'units': if (c.place) hold(c.place, w); add({ do: 'train', of: c.of || 'soldiers', n: n || 10, weight: 2 * w }); break; case 'buildings': add({ do: 'raise', of: c.of || 'cottage', n: n || 3, weight: 2 * w }); break;
      case 'kills': add({ do: 'fight', weight: 3 * w }); break; case 'razed': add({ do: 'storm', ...(c.of ? { of: c.of } : {}), weight: 3 * w }); break; case 'age': add({ do: 'advance', n, weight: 3 * w }); break; case 'tech': add({ do: 'study', of: c.of, weight: 3 * w }); break; case 'relics': add({ do: 'relics', weight: 3 * w }); break; case 'holds': hold(c.place, w); break; case 'counter': grow(c.of, w); break;
    }
  };
  const adds = (l, id) => (l || []).filter((a) => (a.do === 'add' || a.do === 'set') && a.counter === id && OURS.includes(a.who) && !(a.n < 0) && !(a.n?.times < 0));
  function grow(id, w) {
    if (seen.has(id)) return; seen.add(id); const c = (doc.counters || []).find((q) => q.id === id); if (c?.pace > 0) for (const q of c.when || []) toward(q, w);
    for (const r of doc.rules || []) { const l = adds(r.do, id); if (!l.length) continue; for (const a of l) if (typeof a.n === 'object') toward({ ...a.n, n: undefined }, w); const of = r.of ? { of: r.of } : {}; switch (r.on) { case 'kill': case 'fall': add({ do: 'fight', weight: 3 * w }); break; case 'raze': add({ do: 'storm', ...of, weight: 3 * w }); break; case 'train': add({ do: 'train', of: r.of || 'soldiers', n: 40, weight: 2 * w }); break; case 'build': if (r.of) add({ do: 'raise', ...of, n: 12, weight: 2 * w }); break; case 'study': if (r.of) add({ do: 'study', ...of, weight: 2 * w }); break; case 'age': add({ do: 'advance', weight: 2 * w }); break; case 'relic': add({ do: 'relics', weight: 3 * w }); break; case 'take': hold(r.place, w); break; default: for (const q of r.if || []) toward(q, w); } }
    for (const b of doc.screen?.buttons || []) if (adds(b.do, id).length) add({ do: 'press', of: b.id, weight: 2 * w });
  }
  for (const w of doc.win || []) for (const c of w.if) toward(c, 1); for (const r of doc.rules || []) if (r.do.some((a) => a.do === 'win' && OURS.includes(a.who))) { for (const c of r.if || []) toward(c, 1); if (r.on === 'relic') add({ do: 'relics', weight: 3 }); if (r.on === 'raze') add({ do: 'storm', ...(r.of ? { of: r.of } : {}), weight: 3 }); if (r.on === 'build' && r.of) add({ do: 'raise', of: r.of, n: 1, weight: 3 }); if (r.on === 'take') hold(r.place, 1); } if (doc.end?.by && !doc.end.low) toward({ ...doc.end.by, n: undefined }, 0.8);
  if (!out.size && (doc.usual || []).some((u) => ['halls', 'people', 'king'].includes(u))) add({ do: 'fight' }); else if (!(doc.win || []).length && (doc.usual || []).includes('people')) add({ do: 'fight' }); /* the others have to go */
  for (const w of doc.lose || []) for (const c of w.if) if (OURS.includes(c.who) && ['=', '<', '<='].includes(c.is)) { if (c.what === 'units') add({ do: 'train', of: c.of || 'soldiers', n: (c.n || 0) + 2, weight: 2 }); if (c.what === 'buildings') add({ do: 'raise', of: c.of || 'hall', n: (c.n || 0) + 1, weight: 2 }); if (c.what === 'holds') hold(c.place, 1); }
  // Places that pay are worth holding, also when they do not win by themselves.
  for (const r of doc.rules || []) for (const c of r.if || []) if (c.what === 'holds' && UP.includes(c.is) && OURS.includes(c.who) && r.do.some((a) => ['goods', 'units', 'age', 'tech', 'heal', 'boost'].includes(a.do) && OURS.includes(a.who))) hold(c.place, 0.6); for (const r of doc.rules || []) if (r.on === 'take' && r.do.some((a) => a.do === 'goods')) hold(r.place, 0.6);
  for (const b of doc.screen?.buttons || []) if (!b.do.some((a) => a.do === 'fall' && OURS.includes(a.who))) add({ do: 'press', of: b.id }); if (JSON.stringify(doc).includes('"horde"') && ![...out.values()].some((g) => ['hold', 'fight', 'storm'].includes(g.do))) add({ do: 'guard', weight: 2 }); return [...out.values()];
}

/** Whether a type leaves everything as it is in any conquest that has to do with winning: then the computers play it like one. */
export const plain = (raw) => { const doc = lists(raw); return !doc.ai && !doc.win && !doc.lose && !doc.end && !doc.rules && !doc.places && !doc.counters && !doc.screen?.buttons && doc.usual.includes('halls'); };
/** What matters to one computer player at this moment. L: what its strength allows. */
export function plan(S, P, M, L) {
  recount(S); const doc = S.rule.own, st = doc.ai?.style || {}, goals = goalsOf(doc).filter((g) => !g.if || g.if.every((c) => holds(S, c, P.id, HANDS, null, true))), of = (...k) => goals.filter((g) => k.includes(g.do) && (g.weight ?? 1) > 0), want = [0, 0, 0, 0], keep = [0, 0, 0, 0], late = S.tick > 9000 || P.folk >= L.folk * 0.7;
  for (const g of of('stock')) for (let i = 0; i < 4; i++) if (g.of === 'all' || GOODS[i] === g.of) { want[i] += 0.16 * (g.weight ?? 1); if (g.of !== 'all' && late) { M.top ||= [0, 0, 0, 0]; M.top[i] = Math.max(M.top[i], Math.min(g.n || 1e9, P.res[i])); keep[i] = M.top[i] * 0.92; } } if (of('fight', 'storm', 'hold').length) { want[0] += 0.04; want[3] += 0.04; }
  if (st.calm) P.calm = st.calm * TPS; /* something to finish that can be had in this age: no more villagers and no next age than that needs */ const rush = of('train', 'raise').some((g) => (g.weight ?? 1) >= 2 && (g.n || 1) < 40 && kinds(g.of).some((k) => allowed(S, P.id, k)));
  return { goals, of, want, keep, rush, L: { ...L, folk: Math.max(st.folk === 0 ? 0 : 6, Math.round((rush ? Math.min(34, L.folk) : L.folk) * (st.folk ?? 1))), army: Math.max(4, Math.round(L.army * (of('fight').length ? 0.6 : 1))) }, much: st.army ?? 1, /** Whether something may be paid without touching what is being heaped up. */ may: (cost) => cost.every((v, i) => !v || P.res[i] - v >= keep[i]) };
}
const home0 = (S, p) => S.ents.find((e) => e.p === p && e.type === 'hall') || S.starts[p];
/** Builds, trains, learns and presses what the goals ask for. t: what ai.js knows already. Answers whether it is saving up for something. */
export function strive(S, P, give, M, D, t) {
  let saving = false; const { towns, folk, army, raise, home, any, threat } = t, pay = (id) => { const c = costOf(S, P.id, id); return canPay(P, c) || ((saving ||= folk.length > 8), false); };
  for (const g of D.of('raise')) { const l = kinds(g.of).filter((k) => BUILDINGS[k] && allowed(S, P.id, k)), n = l.reduce((a, k) => a + any(k).length, 0); if (l.length && n < (g.n || 1) && folk.length > 4) { const k = l.length > 1 ? l[S.rng.int(l.length)] : l[0]; if (pay(k)) raise(k, home.x, home.y, 99); } }
  for (const g of D.of('train')) { const l = kinds(g.of).map((k) => (k === 'unique' ? ownUnit(S, P.id) : k)).filter((k) => UNITS[k] && allowed(S, P.id, k)), have = t.mine.filter((e) => e.unit && l.includes(e.type)).length + towns.reduce((a, b) => a + b.queue.filter((q) => l.includes(q.type)).length, 0); if (!l.length || have >= (g.n || 10)) continue; const k = l[S.rng.int(l.length)], word = UNITS[k].ownOf ? 'own' : k, from = Object.keys(BUILDINGS).filter((b) => BUILDINGS[b].trains?.includes(word)), b = towns.find((q) => q.done && q.queue.length < 2 && from.includes(q.type)); if (b) { if (pay(k)) give({ k: 'train', b: b.id, type: word }); } else if (!from.some((q) => any(q).some((x) => !x.done)) && from.reduce((a, q) => a + any(q).length, 0) < (P.res[1] > 400 ? 3 : 1)) { const q = from.find((x) => allowed(S, P.id, x)); if (q && pay(q)) raise(q); } }
  for (const g of D.of('study')) for (const q of kinds(g.of)) learn(q, 0); function learn(id, deep) { if (!TECHS[id] || P.techs[id] || deep > 4) return; const w = why(S, P.id, id); if (w?.needs) return learn(w.needs, deep + 1); if (w) return; const from = Object.keys(BUILDINGS).filter((b) => BUILDINGS[b].techs?.includes(id)), b = towns.find((q) => q.done && q.queue.length < 2 && from.includes(q.type)); if (b) { if (pay(id)) give({ k: 'study', b: b.id, tech: id }); } else if (!from.some((q) => any(q).length)) { const q = from.find((x) => allowed(S, P.id, x)); if (q && pay(q)) raise(q); } }
  if (D.of('relics').length && P.charter > 2 && folk.length > 8) raise('abbey'); for (const g of D.of('advance')) if ((!g.n || P.charter < g.n) && !P.advancing && folk.length > 9) { const hall = towns.find((b) => b.type === 'hall' && b.done); if (hall && allowed(S, P.id, 'charter')) { if (pay('charter') && !hall.queue.some((q) => q.tech)) give({ k: 'study', b: hall.id, tech: 'charter' }); } }
  // What is heaped up may also be bought.
  for (const g of D.of('stock')) { const r = GOODS.indexOf(g.of); if (r < 0 || !any('market').some((b) => b.done)) { if (r === 3 && folk.length > 14) raise('market'); continue; } if (S.tick % 60 < 20) for (let i = 0; i < 4; i++) if (i !== r && P.res[i] > 700 && D.keep[i] === 0) { give({ k: 'trade', give: i, get: r }); break; } }
  for (const g of D.of('press')) { const b = (S.rule.own.screen?.buttons || []).find((q) => q.id === g.of); if (!b || ready(S, P.id, b, HANDS)) continue; if (g.guessed && !wise(S, P, b, army, threat)) continue; const at = b.at === 'land' ? aim(S, P, b, home) : {}; if (at) give({ k: 'rule', b: b.id, ...at }); } return saving;
}
/** Whether this is the moment for a button nobody has said anything about. */
function wise(S, P, b, army, threat) {
  const c = b.cost || {}; if (GOODS.some((g, i) => (c[g] || 0) > 0 && P.res[i] < c[g] * 1.3)) return false; const fights = !!threat || army.some((u) => u.order.k === 'attack'); return doneBy(S.rule.own, b.id).every((a) => (a.do === 'boost' && a.secs ? a.of === 'economy' || fights : a.do === 'heal' ? army.length > 3 && fights : a.do === 'truce' ? !!a.on === !!threat : true));
}
/** Where to use a button that wants a place: a strike where many of the others and none of one's own are, everything else at home. */
function aim(S, P, b, home) {
  const does = doneBy(S.rule.own, b.id); if (!does.some((a) => a.do === 'strike')) { const h = S.own.held.flatMap((l, i) => l.map((t, j) => [t, S.rule.spots[i][j]])).find(([t]) => t === P.team); return h && does.some((a) => a.do === 'units') ? { x: h[1][0], y: h[1][1] } : { x: home.x, y: Math.min(S.N - 1, home.y + 4) }; }
  let best = null, bs = 3; const them = S.ents.filter((e) => e.hp > 0 && !e.in && foes(S, P.id, e.p) && !hidden(S, e, P.id)), us = S.ents.filter((e) => e.hp > 0 && e.p >= 0 && S.players[e.p].team === P.team), step = Math.max(1, them.length / 24 | 0); for (let i = 0; i < them.length; i += step) { const q = them[i]; let v = 0; for (const e of them) if (gap(q, e) < 4) v += e.unit ? 1 : e.type === 'hall' || e.type === 'keep' ? 5 : 2; for (const e of us) if (gap(q, e) < 7) v -= 4; if (v > bs) { bs = v; best = q; } } return best && { x: best.x, y: best.y };
}

/** Brings the soldiers to the places that have to be held, and home when they are to guard it. Answers with those who are free for a march; null: nobody marches. can(x, y, n): whether one can walk there. */
export function station(S, P, give, D, mine, army, home, can) {
  const H = D.of('hold'), go = (l, x, y) => l.length && give({ k: 'go', ids: l.map((u) => u.id), x, y, amove: true }); /* whoever has to be alive for the win stays at home */ const dear = new Set(D.of('train').filter((g) => (g.n || 0) < 40).flatMap((g) => kinds(g.of))), save = dear.size && !H.length && !D.of('fight', 'storm').length; let free = save ? army.filter((u) => !dear.has(u.type)) : army.slice();
  if (H.length) {
    const doc = S.rule.own, spots = []; doc.places.forEach((p, i) => { if (H.some((g) => !g.place || g.place === p.id)) S.rule.spots[i].forEach(([x, y], j) => { if (can(x | 0, y | 0, 1)) spots.push({ x, y, r: p.r, by: p.by && new Set(kinds(p.by)), held: S.own.held[i][j], in: [], due: 0, foes: 0, near: 0, d: (x - home.x) * (x - home.x) + (y - home.y) * (y - home.y) }); }); });
    if (spots.length) {
      const far = (u, s) => (u.x - s.x) * (u.x - s.x) + (u.y - s.y) * (u.y - s.y), nextTo = (x, y) => { let b = null, bd = 1e9; for (const s of spots) { const d = (x - s.x) * (x - s.x) + (y - s.y) * (y - s.y); if (d < bd) { bd = d; b = s; } } return [b, bd]; };
      for (const e of S.ents) if (e.unit && e.hp > 0 && !e.in && e.p !== P.id && e.p !== -1) { const [s, d] = nextTo(e.x, e.y); if (d > (s.r + 5) * (s.r + 5)) continue; if (foes(S, P.id, e.p) || (S.truce && S.players[e.p].team !== P.team)) { if (soldier(e)) s.foes++; } else if (d < s.r * s.r && (s.by ? s.by.has(e.type) : soldier(e))) s.near++; }
      const pool = [...new Set([...free, ...mine.filter((u) => u.unit && !u.in && spots.some((s) => s.by?.has(u.type)))])]; for (const s of spots) s.need = s.near > 2 && !s.foes ? 0 : Math.max(s.by ? 1 : 3, Math.ceil(s.foes * 1.3));
      const left = []; for (const u of pool) { const o = u.order, to = (o.k === 'move' || o.k === 'attack') && (o.home || o.x != null) ? nextTo(o.x ?? o.home[0], o.y ?? o.home[1]) : null, [s, d] = nextTo(u.x, u.y), fit = (q) => !q.by || q.by.has(u.type); if (d < (s.r - 0.5) * (s.r - 0.5) && fit(s) && s.in.length < s.need + 2) s.in.push(u); else if (to && to[1] < to[0].r * to[0].r && fit(to[0]) && to[0].due + to[0].in.length < to[0].need + 2) to[0].due++; else left.push(u); }
      spots.sort((a, b) => (a.held === P.team) - (b.held === P.team) || a.d - b.d); let rest = left; for (const s of spots) { const miss = s.need - s.in.length - s.due; if (miss <= 0) continue; const l = rest.filter((u) => !s.by || s.by.has(u.type)).sort((a, b) => far(a, s) - far(b, s) || a.id - b.id).slice(0, miss); if (!l.length || (s.foes && l.length + s.in.length + s.due < Math.min(s.foes * 0.8, pool.length * 0.8))) continue; go(l, s.x, s.y); rest = rest.filter((u) => !l.includes(u)); s.due += l.length; }
      free = rest.filter((u) => soldier(u)); if (!D.of('fight', 'storm').length) { const lazy = free.filter((u) => u.order.k === 'idle' && nextTo(u.x, u.y)[1] > 100); if (lazy.length) { const s = spots.reduce((a, b) => (b.in.length + b.due - b.foes < a.in.length + a.due - a.foes ? b : a)); go(lazy, s.x, s.y); } return null; }
    }
  }
  if (D.of('guard').length && !D.of('fight', 'storm').length) { const h = home0(S, P.id) || home, lazy = free.filter((u) => u.order.k === 'idle' && (u.x - h.x) * (u.x - h.x) + (u.y - h.y) * (u.y - h.y) > 260); go(lazy, h.x, Math.min(S.N - 2, h.y + 5)); return null; } return free;
}
/** Who or what the march goes for, when the type says something about it: the nearest fighters, or buildings of a kind. undefined: as always. */
export function quarry(S, P, D, from, can) {
  const fight = D.of('fight').length > 0, storm = D.of('storm'), all = storm.some((g) => !g.of), of = new Set(storm.flatMap((g) => kinds(g.of))); if (!fight && !storm.length) return undefined; let b = null, bd = 1e12;
  for (const e of S.ents) { if (e.hp <= 0 || e.in || e.sea || e.air || !foes(S, P.id, e.p) || hidden(S, e, P.id)) continue; let k = 0; if (e.unit) k = fight ? (soldier(e) ? 1 : e.cls === 'folk' ? 1.6 : e.cls === 'beast' ? 0 : 2.5) : 0; else if (BUILDINGS[e.type].wall || BUILDINGS[e.type].track) k = 0; else k = of.has(e.type) ? 0.5 : all ? 1 : fight && e.type !== 'field' ? 4 : 0; if (!k) continue; const dx = e.x - from.x, dy = e.y - from.y, d = (dx * dx + dy * dy) * k; if (d < bd && can(e.unit ? e.x | 0 : e.tx, e.unit ? e.y | 0 : e.ty, e.unit ? 1 : e.size)) { bd = d; b = e; } } return b || undefined;
}
