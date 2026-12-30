// Leads through a chapter of a campaign, step by step: what has to be done, who says what, when it is lost, and what is worth remembering.
// It only reads the match and answers with orders, like a player does; the screen is somebody else's business (src/ui/story.js), so the tests play
// every chapter without one. A step:
//   { id, say: [lines], enter(c), every(c), event(c, e), goals: [...], lost(c), out(c), after: [lines], rest: seconds, wait: true = until everything is said }
// A goal:
//   { text | text(c), ok(c), n(c) → [have, need], how: { touch, mouse } | text | (c) => …, mark(c) → places or people, point: button on the screen, free: true = may be left out, live: true = can be lost again }
// show(c) of a step does what the player should do. "Show me" uses it, and so do the tests.
import { UNITS, BUILDINGS, TPS, NODE_RES } from '../sim/data.js';
import { soldier, foes, canPlace, costOf, canPay, why, gap, mayEnter, stat } from '../sim/sim.js';
import { K } from '../sim/map.js';

const KIND = { wood: [K.TREE], berries: [K.BERRY], stone: [K.STONE], gold: [K.SILVER], fish: [K.FISH], meat: [K.MEAT] }, RES = ['food', 'wood', 'stone', 'gold'];

/** on: what the screen can answer: say(keys, urgent), speaking(), look(x, y), eye(), chosen() → set of ids, choose(ids), group(i) → how many, news(text, more), goals(list), save(step, vars), won(), lost(text). All of it may be missing. */
export function createDirector({ S, chapter, send, step = 0, vars = null, mid = null, on = {} }) {
  const steps = chapter.steps, spots = chapter.spots || {}; /* who has been given something to do in this round of show() */ const given = new Set(); let at = -1, began = 0, ready = 0, done = [], over = false, resting = -1, told = [], strayed = 0, lastSay = 0; const speaks = () => !!on.speaking?.();
  const live = (e) => e.hp > 0, list = (us) => (us == null ? [] : typeof us === 'string' ? c.tagged(us) : Array.isArray(us) ? us : [us]), place = (x, y) => (typeof x === 'string' ? spots[x] : Array.isArray(x) ? x : typeof x === 'object' ? [x.x, x.y] : [x, y]);
  const fate = (what, more) => send({ k: 'tale', p: 0, what, ...more }), each = (us, f) => { const by = new Map(); for (const u of list(us)) given.add(u.id), (by.get(u.p) || by.set(u.p, []).get(u.p)).push(u.id); for (const [p, ids] of by) for (let i = 0; i < ids.length; i += 150) f(p, ids.slice(i, i + 150)); };

  const c = {
    S, v: vars ? structuredClone(vars) : {}, s: {}, spots, get P() { return S.players[0]; }, get sec() { return (S.tick - began) / TPS; }, get on() { return on; }, get step() { return steps[at]; },
    // ── who and what is there ──
    mine: (f = () => true) => S.ents.filter((e) => e.p === 0 && live(e) && f(e)), of: (p, f = () => true) => S.ents.filter((e) => e.p === p && live(e) && f(e)), tagged: (tag, f = () => true) => S.ents.filter((e) => e.tag === tag && live(e) && f(e)), one: (type) => S.ents.find((e) => e.type === type && live(e)),
    units: (type) => c.mine((e) => e.type === type && e.unit), n: (type) => S.ents.reduce((a, e) => a + (e.p === 0 && e.type === type && live(e) && (e.unit || e.done) ? 1 : 0), 0), any: (type) => c.mine((e) => e.type === type).length, folk: (f = () => true) => c.mine((e) => e.cls === 'folk' && f(e)), army: (f = () => true) => c.mine((e) => soldier(e) && f(e)),
    house: (type) => S.ents.find((e) => e.p === 0 && e.type === type && live(e) && e.done), idle: () => c.folk((e) => e.order.k === 'idle' && !e.in), job: (e) => (e.order.k === 'drop' && e.order.then ? e.order.then : e.order),
    /** How many villagers work for 'food', 'wood', 'stone' or 'gold'. */
    at: (res) => c.folk((e) => { const o = c.job(e), r = RES.indexOf(res); return o.k === 'gather' ? NODE_RES[o.kind] === r : r === 0 && (o.k === 'farm' || o.k === 'hunt'); }).length,
    near: (us, x, y, r) => { const [a, b] = place(x, y), q = typeof x === 'string' || typeof x === 'object' ? y ?? 4 : r; return list(us).filter((e) => (e.x - a) * (e.x - a) + (e.y - b) * (e.y - b) < q * q); }, far: (e, x, y) => { const [a, b] = place(x, y); return Math.hypot(e.x - a, e.y - b); }, mid: (us) => { const l = list(us); return l.length ? { x: l.reduce((a, e) => a + e.x, 0) / l.length, y: l.reduce((a, e) => a + e.y, 0) / l.length } : null; },
    count: (k, f = () => true) => told.filter((e) => e.k === k && f(e)).length, done: (i) => !!done[i], chosen: () => on.chosen?.() || new Set(), group: (i) => on.group?.(i) ?? 0, eye: () => on.eye?.() || null,
    /** The nearest tree, bush or vein. */
    node(kind, x, y, r = 40) { const [a, b] = place(x, y), ks = KIND[kind]; let best = null, bd = r * r; for (let j = Math.max(0, b - r | 0); j <= Math.min(S.N - 1, b + r | 0); j++) for (let i = Math.max(0, a - r | 0); i <= Math.min(S.N - 1, a + r | 0); i++) { if (!ks.includes(S.nodeK[j * S.N + i])) continue; const d = (i + 0.5 - a) * (i + 0.5 - a) + (j + 0.5 - b) * (j + 0.5 - b); if (d < bd) { bd = d; best = { x: i + 0.5, y: j + 0.5, r: 0.8 }; } } return best; },
    /** Whether somebody of player p could walk from one place to the other. */
    way(p, x, y) { const [a, b] = place(x), [u, v] = place(y), D = S.paths.field(S.players[p].team, u | 0, v | 0, 1, 1); return D[(b | 0) * S.N + (a | 0)] < 1e9; },
    // ── what the story does ──
    add: (type, n, x, y, more = {}) => { const [a, b] = place(x, y), m = typeof x === 'string' || typeof x === 'object' ? y || {} : more, { p = 0, ...rest } = m; fate('add', { type, n, x: a, y: b, to: p, ...rest }); },
    build: (type, x, y, more = {}) => { const [a, b] = place(x, y), m = typeof x === 'string' || typeof x === 'object' ? y || {} : more, { p = 0, ...rest } = m; fate('house', { type, x: a | 0, y: b | 0, to: p, ...rest }); },
    own: (us, p = 0) => fate('own', { ids: list(us).map((e) => e.id), to: p }), gone: (us) => { const l = list(us); if (l.length) fate('gone', { ids: l.map((e) => e.id) }); }, slay: (us) => { const l = list(us); if (l.length) fate('slay', { ids: l.map((e) => e.id) }); }, hurt: (us, part) => fate('hurt', { ids: list(us).map((e) => e.id), part }), heal: (us, n) => fate('hurt', { ids: list(us).map((e) => e.id), n }), tag: (us, tag) => fate('tag', { ids: list(us).map((e) => e.id), tag }),
    /** goods: so much more. stock: at least so much. What the player has gathered is never taken away. */
    goods: (...res) => fate('goods', { res }), stock: (...res) => fate('goods', { res, set: true }), learn: (p, ...l) => fate('tech', { to: p, list: l }), age: (p, n, quiet = false) => { const h = S.ents.find((e) => e.p === p && e.type === 'hall') || S.starts[p]; fate('age', { to: p, n, quiet, x: h.x, y: h.y }); }, truce: (yes) => fate('truce', { on: yes }), ground: (tiles, t) => { for (let i = 0; i < tiles.length; i += 400) fate('ground', { tiles: tiles.slice(i, i + 400), t }); }, alarm: (yes, seconds) => fate('alarm', { on: yes, n: seconds ? seconds * TPS : 0 }), season: (n) => fate('still', { n }), arm: (us, yes = true) => fate('arm', { ids: list(us).map((e) => e.id), on: yes }), missile: (x, y, { p = 1, seconds = 50, r = 7, ill = 25, from } = {}) => { const [a, b] = place(x, y), [u, v] = from ? place(from) : [a, b]; fate('missile', { to: p, x: a, y: b, fx: u, fy: v, r, ill: ill, n: seconds * TPS }); }, order: (q) => { for (const i of q.ids || []) given.add(i); send({ p: 0, ...q }); }, line: (p, line) => fate('line', { to: p, line }),
    /** What may be built, trained and studied from now on: more than before, or everything. */
    may: (...ids) => { c.v.only = [...new Set([...(c.v.only || S.tale?.only || []), ...ids.flat()])]; fate('only', { list: c.v.only }); }, all: () => { c.v.only = null; fate('only', { list: null }); },
    say: (...keys) => { lastSay = S.tick; on.say?.(keys.flat()); }, look: (x, y) => { const [a, b] = place(x, y); on.look?.(a, b); }, news: (text, more) => on.news?.(text, more), lose(text) { if (!over) { over = true; on.lost?.(text); } },
    // ── orders, for either side ──
    go: (us, x, y, more = {}) => { const [a, b] = place(x, y), m = typeof x === 'string' || typeof x === 'object' ? y || {} : more; each(us, (p, ids) => send({ k: 'go', p, ids, x: a, y: b, ...m })); }, war: (us, x, y) => { const [a, b] = place(x, y); c.go(us, a, b, { amove: true }); }, hit: (us, t) => t && each(us, (p, ids) => send({ k: 'go', p, ids, x: t.x, y: t.y, id: t.id })), use: (us, t) => t && each(us, (p, ids) => send({ k: 'go', p, ids, x: t.x, y: t.y, ...(t.id ? { id: t.id } : {}) })), enter: (us, t) => t && each(us, (p, ids) => send({ k: 'go', p, ids, x: t.x, y: t.y, id: t.id, enter: true })), stance: (us, v) => each(us, (p, ids) => send({ k: 'stance', p, ids, v })), stop: (us) => each(us, (p, ids) => send({ k: 'stop', p, ids })), bell: (yes) => send({ k: 'bell', p: 0, on: yes }), leave: (b) => b && send({ k: 'leave', p: b.p, b: b.id }),
    // ── how it is done: only for show() ──
    do: {
      /** Sees to it that n villagers work for this: the idle ones first, then those who do something else. */
      gather(kind, n, x, y, rob = true) { const res = { berries: 'food', meat: 'food', fish: 'food' }[kind] || kind, need = n - c.at(res); if (need <= 0) return 0; const l = c.idle().filter((e) => !given.has(e.id)), more = rob && l.length < need ? c.folk((e) => !e.in && !given.has(e.id) && c.job(e).k === 'gather' && RES[NODE_RES[c.job(e).kind]] !== res) : [], us = [...l, ...more].slice(0, need); const near2 = c.mine((e) => e.done && e.type === { wood: 'sawpit', gold: 'delving', stone: 'delving' }[kind]).sort((a, b) => c.far(a, x ?? a.x, y ?? a.y) - c.far(b, x ?? b.x, y ?? b.y))[0], at2 = near2 && c.far(near2, x ?? near2.x, y ?? near2.y) < 18 ? near2 : null; for (const u of us) { const t = at2 ? c.node(kind, at2.x, at2.y) : c.node(kind, x ?? u.x, y ?? u.y); if (t) c.go(u, t.x, t.y); } return us.length; },
      build(type, x, y, n = 3) { const open = S.ents.find((e) => e.p === 0 && e.type === type && !e.done && live(e)), us = c.folk((e) => !e.in && !given.has(e.id) && (!open || c.job(e).k !== 'build')).sort((a, b) => (a.order.k === 'idle' ? 0 : 9) + c.far(a, x, y) - (b.order.k === 'idle' ? 0 : 9) - c.far(b, x, y)).slice(0, n); if (!us.length) return !!open; if (open) { if (!S.ents.some((e) => e.p === 0 && e.order?.k === 'build' && e.order.b === open.id)) c.use(us, open); return true; } if (why(S, 0, type) || !canPay(c.P, costOf(S, 0, type))) return false; const [a, b] = place(x, y); for (let r = 0; r < 9; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.max(Math.abs(i), Math.abs(j)) === r && canPlace(S, 0, type, (a | 0) + i, (b | 0) + j)) { us.forEach((u) => given.add(u.id)); send({ k: 'build', p: 0, type, ids: us.map((u) => u.id), x: (a | 0) + i, y: (b | 0) + j }); return true; } return false; },
      /** One villager for every farm, and a new farm at the next of these places until there are n. */
      farm(n, places) { const at2 = (e) => c.job(e).k === 'farm' || (e.order.k === 'build' && S.byId.get(e.order.b)?.type === 'field'), workers = c.folk(at2), all = c.mine((e) => e.type === 'field'), free = all.filter((f) => !workers.some((u) => c.job(u).b === f.id)); for (const f of free.slice(0, 2)) { const u = c.idle().find((e) => !given.has(e.id)) || c.folk((e) => !given.has(e.id) && !e.in && c.job(e).k === 'gather')[0]; if (u) c.use(u, f); } if (!free.length && all.length < n && canPay(c.P, costOf(S, 0, 'field'))) { const u = c.idle().find((e) => !given.has(e.id)) || c.folk((e) => !given.has(e.id) && !e.in && c.job(e).k === 'gather')[0]; if (u) for (const [x, y] of places) if (canPlace(S, 0, 'field', x, y)) { given.add(u.id); send({ k: 'build', p: 0, type: 'field', ids: [u.id], x, y }); break; } } return workers.length; },
      line(type, spots2) { const us = c.folk((e) => !e.in).slice(0, 4); if (us.length && spots2.length) send({ k: 'build', p: 0, type, ids: us.map((u) => u.id), line: spots2 }); },
      train(type, n = 1) { const b = S.ents.filter((e) => e.p === 0 && !e.unit && e.done && live(e) && BUILDINGS[e.type].trains?.includes(type)).sort((p, q) => p.queue.length - q.queue.length)[0]; if (b && !b.queue.length) for (let i = 0; i < n; i++) send({ k: 'train', p: 0, b: b.id, type }); return !!b; },
      study(tech) { const b = S.ents.find((e) => e.p === 0 && !e.unit && e.done && live(e) && BUILDINGS[e.type].techs?.includes(tech)); if (b && !b.queue.some((q) => q.tech === tech)) send({ k: 'study', p: 0, b: b.id, tech }); return !!b; }, rally: (type, x, y) => { const b = c.house(type), [a, d] = place(x, y); if (b) send({ k: 'rally', p: 0, b: b.id, x: a, y: d }); }, trade: (give, get) => send({ k: 'trade', p: 0, give, get }), choose: (us) => on.choose?.(list(us).map((e) => e.id)),
      /** Everybody who can fight goes for the nearest enemy that is known. */
      war(us = c.army(), f = () => true) { const l = list(us); if (!l.length) return; const m = c.mid(l); let t = null, bd = 1e9; for (const e of S.ents) if (e.p > 0 && live(e) && foes(S, 0, e.p) && f(e)) { const d = Math.hypot(e.x - m.x, e.y - m.y); if (d < bd) { bd = d; t = e; } } if (!t) return; if (t.unit) c.war(l, t.x, t.y); else c.hit(l, t); return t; },
    },
  };

  function begin(i, again = false) {
    at = i; const s = steps[i]; if (!s) { over = true; on.won?.(); return; } c.s = {}; done = (s.goals || []).map(() => false); resting = -1; told = []; if (!again) on.save?.(i, structuredClone(c.v)); began = S.tick; ready = S.tick + 6; strayed = 0; s.enter?.(c); if (s.say) { lastSay = S.tick; on.say?.(s.say, 'step'); } on.goals?.(shown());
  }
  const call = (f) => (typeof f === 'function' ? f(c) : f), shown = () => (steps[at]?.goals || []).map((g, i) => ({ g, i, text: call(g.text), ok: done[i], n: call(g.n) || null, free: !!g.free, how: call(g.how) || null, mark: done[i] ? null : g.mark || null, point: done[i] ? null : call(g.point) || null }));
  function check() {
    const s = steps[at]; let all = true, changed = false; for (const [i, g] of (s.goals || []).entries()) { const was = done[i]; if (!was || g.live) done[i] = !!g.ok(c); if (done[i] !== was) { changed = true; if (done[i]) { g.then?.(c); on.tick?.(g); } } if (!done[i] && !g.free) all = false; }
    if (!s.goals?.length) all = s.until ? !!s.until(c) : c.sec >= (s.time ?? 0); if (all && s.wait && speaks()) all = false; if (changed) on.goals?.(shown()); return all;
  }

  /** Whoever the story is about must not die unnoticed. */
  let warned = -9999; function hurt() { const h = S.ents.find((e) => e.p === 0 && e.unit && UNITS[e.type].hero && live(e) && e.hp < stat(S, 0, e.type).hp * 0.45); if (h && S.tick - warned > 14 * TPS && S.tick - (h.hitAt ?? -999) < 60) { warned = S.tick; on.news?.(`${UNITS[h.type].name} is badly hurt: bring him back!`, { bad: true, ic: 'heart', at: { x: h.x, y: h.y } }); } }
  /** In the middle of a step again: nothing is given a second time, only the last words are said once more. */
  function resume(m) { at = step; c.s = structuredClone(m.s || {}); done = (steps[at].goals || []).map((_, i) => !!m.done?.[i]); told = structuredClone(m.told || []); ({ began, ready, resting, strayed, warned } = m); lastSay = S.tick; if (resting < 0 && steps[at].say) on.say?.(steps[at].say, 'step'); on.goals?.(shown()); }
  if (mid && steps[step]) resume(mid); else begin(step, step > 0 || !!vars);
  const api = {
    c, get at() { return at; }, get over() { return over; }, get goals() { return shown(); }, get step() { return steps[at]; }, get total() { return steps.length; },
    /** Everything that has to be remembered to go on from this very moment. */
    memo: () => (over || !steps[at] ? null : { step: at, id: steps[at].id, vars: structuredClone(c.v), mid: { s: structuredClone(c.s), done: [...done], told: structuredClone(told), began, ready, resting, strayed, warned } }),
    /** What has just happened in the match, and one look at how things stand. Once for every step of the simulation. */
    tick(events) {
      if (over) return; const s = steps[at]; if (events?.length) { for (const e of events) { if (e.k !== 'shoot' && e.k !== 'clash' && e.k !== 'land') told.push(e); s.event?.(c, e); } } if (S.over) { over = true; return; } if (S.tick < ready) return;
      if (resting >= 0) { if (S.tick >= resting && !(s.wait && speaks())) begin(at + 1); return; } if (S.tick % 10 === 0) { s.every?.(c); hurt(); } if (over || S.tick % 5) return; const why2 = s.lost?.(c) || chapter.lost?.(c); if (why2) { c.lose(why2); return; }
      if (check()) { s.out?.(c); if (s.after) c.say(...s.after); resting = S.tick + Math.round((s.rest ?? 1.4) * TPS); return; }
      if (s.nag && !speaks() && c.sec > (s.nag[1] || 40) * (strayed + 1) && S.tick - lastSay > 25 * TPS && strayed < 2) { strayed++; c.say(s.nag[0]); }
    },
    show() { given.clear(); if (!over && resting < 0) steps[at].show?.(c); }, get can() { return !!steps[at]?.show && resting < 0; }, skip() { if (!over && resting < 0) { steps[at].out?.(c); resting = S.tick + 8; } /* its last orders have to be carried out before the next part is written down */ },
  }; return api;
}
export { gap, mayEnter, UNITS };
