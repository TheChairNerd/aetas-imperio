// Every unit, and every building of every age, drawn up on one field with its name: for looking at them in the map editor. ?editor=units and ?editor=buildings open it at once.
import { el, press, icon } from './dom.js';
import { at } from '../files.js';
import { CHARTERS, TECHS, UNITS, BUILDINGS, REALMS } from '../sim/data.js';
import { nameOf, stat, loose, firesOf } from '../sim/sim.js';
import { lookOf } from '../view/troops.js';
import { best, ask, sets, AGE_LOOK } from '../view/houses.js';
import { squares } from '../view/squares.js';
import { TEAM } from '../view/shared.js';
import { T } from '../sim/map.js';

const N = 76, Q = Math.SQRT1_2, MID = N / 2, spot = (u, v) => [MID + (u + v) * Q, MID + (v - u) * Q]; // u to the right of the picture, v towards whoever looks
// [age whose looks they wear, name of the row or nothing for the age's own, how far apart, who]
const ROWS = [
  [1, '', 2.3, 'settler settler hewer regent sheep deer boar relic'],
  [2, '', 2.5, 'hewer warden fowler skirmisher outrider firewagon trader'],
  [3, '', 2.5, 'hewer warden fowler friar petard horsebow ironrider camel tusker boltcart breaker mangonel'],
  [3, 'Special units', 2.5, 'own_aldermark own_korrund own_vessany own_hallin own_ombari own_quenlow own_jorvane own_sarevo own_lindrel own_oyuun own_tirrash own_meshet'],
  [4, '', 2.6, 'hewer warden outrider ironrider gunner bombard stonecaster'],
  [5, '', 2.6, 'settler settler trooper grenadier marksman friar raider charger fieldgun'],
  [6, '', 2.8, 'settler settler trooper grenadier marksman friar rover tank carrier fieldgun trader flyer'],
  [7, '', 2.8, 'settler settler trooper grenadier marksman friar rover tank carrier fieldgun trader flyer bomber'],
  [8, '', 2.8, 'settler settler trooper grenadier marksman friar rover tank carrier fieldgun trader flyer bomber'],
];
const FLEET = [[1, 'fishboat'], [1, 'cog'], [2, 'tradecog'], [2, 'galley'], [3, 'fireboat'], [3, 'demoship'], [4, 'gunship'], [5, 'cog'], [5, 'ironclad'], [6, 'submarine']], DEEP = 3.5, FIRST = -11.5, SEA = -19;

/** The sets there are to build with: who builds so, and in which age. Between the first age and the fifth every family of peoples has its own. */
export const SETS = [['', 'aldermark', 1], ['River peoples', 'aldermark', 4], ['Mountain peoples', 'korrund', 4], ['Coast peoples', 'vessany', 4], ['Steppe peoples', 'oyuun', 4], ['', 'aldermark', 5], ['', 'aldermark', 6], ['', 'aldermark', 7], ['', 'aldermark', 8]];
const STREETS = [[-10.2, 'hall keep beacon college market'], [-2.3, 'workyard abbey yard butts stable forge'], [4.4, 'cottage cottage2 cottage3 granary sawpit delving field outpost tower guntower'], [11, 'plant airfield lab']];

/** The field: grass, and a lake behind it for the ships. */
function lake(terrain, SEA) { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = ((x + 0.5 - MID) - (y + 0.5 - MID)) * Q, v = ((x + 0.5 - MID) + (y + 0.5 - MID)) * Q; if ((u / 25) ** 2 + ((v - SEA) / 4.6) ** 2 < 1) terrain[y * N + x] = T.LAKE; } }
const field = (terrain, name, placed) => ({ N, seed: 7, name, terrain, nodeK: new Uint8Array(N * N), starts: [{ x: 4, y: 4 }, { x: N - 6, y: N - 6 }], placed, bare: true });

/** All that one people builds in one age, every building where its counterpart of the other ages stands. */
export async function paradeStreet(k) {
  await sets(); const [, realm, age] = SETS[k], look = REALMS[realm].look, terrain = new Uint8Array(N * N), placed = [], tags = [], SHORE = SEA - 2.6, here = (t) => { const c = BUILDINGS[t].charter || 1; return c <= age && !(t === 'palisade' && age > 4); }, borrowed = (t) => age > 4 && !best(t, look, age).startsWith(AGE_LOOK[age] + '-'); lake(terrain, SHORE);
  const put = (t, x, y, as) => { const n = BUILDINGS[t].size; placed.push({ t, p: 0, x, y }); tags.push({ house: t, as, tx: x, ty: y, x: x + n + 0.15, y: y + n + 0.15, borrowed: borrowed(as || t) }); };
  for (const [v, who] of STREETS) { const all = who.split(' ').map((as) => [as.replace(/[23]$/, ''), as]), wide = all.map(([t]) => BUILDINGS[t].size * Math.SQRT2 + 1.5); let u = -wide.reduce((a, b) => a + b, 0) / 2; if (v > 10) u = -19; all.forEach(([t, as], i) => { const n = BUILDINGS[t].size, [x, y] = spot(u + wide[i] / 2, v); u += wide[i]; if (here(t) && !(as === 'cottage3' && (age < 2 || age > 4))) put(t, Math.round(x - n / 2), Math.round(y - n / 2), t === 'cottage' ? as : undefined); }); }
  const row = (kinds, u, v) => { const [x, y] = spot(u, v).map(Math.round); kinds.forEach((t, i) => placed.push({ t, p: 0, x: x + i, y })); const g = kinds[2]; tags.push({ house: kinds[0], also: g, x: x + 3.4, y: y + 1.6 }); }; if (here('wall')) row(['wall', 'wall', 'gate', 'wall', 'wall'], 4, 8.6); if (here('palisade')) row(['palisade', 'palisade', 'picket', 'palisade', 'palisade'], 13, 8.6);
  const own = Object.keys(REALMS).filter((q) => REALMS[q].look === look).map((q) => 'own_' + q), line = (a, all, v) => { const gap = a > 4 ? 2.9 : 2.7; all.forEach((t, i) => { let [x, y] = spot((i - (all.length - 1) / 2) * gap, v); if (t === 'relic') { x = Math.floor(x) + 0.5; y = Math.floor(y) + 0.5; } const o = { t, p: age > 1 && age < 5 ? a - 1 : 0, x, y }; placed.push({ ...o }); tags.push(o); }); const [x, y] = spot(-(all.length + 1) / 2 * gap - 1.4, v); tags.push({ age: a, name: '', x, y }); };
  const since = age > 1 && age < 5 ? 2 : age, rows = ROWS.filter(([a, name]) => a >= since && a <= age && !name), first = age === 1 ? 10.5 : age < 5 ? 14 : 16.5; rows.forEach(([a, , , who], i) => line(a, [...who.split(' '), ...(a === 4 ? own : [])], first + i * 3.6));
  FLEET.filter(([a]) => a >= since && a <= age).forEach(([a, t], i, all) => { const [x, y] = spot((i - (all.length - 1) / 2) * 5.4 + 2, SHORE + 1), o = { t, p: age > 1 && age < 5 ? a - 1 : 0, x, y }; placed.push({ ...o }); tags.push(o); });
  const wet = (x, y, n) => { let c = 0; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) c += terrain[(y + j) * N + x + i] ? 1 : 0; return c; }; for (let v = SHORE - 9; v < SHORE; v += 0.25) { const [x, y] = spot(-14, v).map(Math.round); if (wet(x, y, 3) >= 4) { put('harbour', x, y); break; } } if (here('fishtrap')) { const [x, y] = spot(-8, SHORE - 2.2).map(Math.round); put('fishtrap', x, y); }
  await Promise.all([...new Set([...tags.flatMap((t) => [t.as || t.house, t.also]), 'wallx', 'gate', 'palisadex', 'picket'].filter(Boolean))].map((t) => ask(best(t, look, age), true)));
  return { land: field(terrain, 'Units and buildings', placed), tags, ages(S) { paradeAges(S); const P = S.players[0]; P.realm = realm; study(P, age); } };
}

/** The sixteen colours a player can have, for trying them out on everything that is drawn up. */
export const PAINTS = TEAM.map((c, i) => ['#' + c.getHexString(), ['Blue', 'Red', 'Gold', 'Green', 'Purple', 'Orange', 'Teal', 'White', 'Pink', 'Black', 'Lime', 'Sky blue', 'Brown', 'Burgundy', 'Navy', 'Magenta'][i]]);
export function paintBox(now, act) { const box = el('div.paints.oak', el('b', 'Player colour')); PAINTS.forEach(([c, name], i) => { const b = press(el('button' + (i === now ? '.on' : ''), { 'aria-label': name, title: name, style: { background: c } }), () => { if (b.classList.contains('on')) return; for (const o of box.querySelectorAll('button')) o.classList.toggle('on', o === b); act(i); }); box.append(b); }); box.style.pointerEvents = 'auto'; return box; }
/** The buttons for going from one to the next. */
export function paradeBar(now, go, plots) { const tick = press(el('button' + (plots.on ? '.on' : ''), { title: 'The squares every building takes' }, 'Squares'), () => { plots.on = !plots.on; tick.classList.toggle('on', plots.on); plots.turn(plots.on); }); return el('div.sets.oak', [...[['Proving ground', 'proving'], ['Unit tree', 'tree'], ['All units', -1], ...SETS.map(([name, , age], i) => [name || CHARTERS[age].name, i])].map(([name, i]) => press(el('button' + (i === now ? '.on' : ''), name), () => { if (i !== now) go(i); })), ...(now >= 0 ? [tick] : [])]); }

export function paradeGround() {
  const terrain = new Uint8Array(N * N), placed = [], tags = []; lake(terrain, SEA);
  const put = (t, age, u, v) => { let [x, y] = spot(u, v); if (t === 'relic') { x = Math.floor(x) + 0.5; y = Math.floor(y) + 0.5; } placed.push({ t, p: age - 1, x, y }); tags.push({ t, p: age - 1, x, y }); }, row = (age, name, u, v) => { const [x, y] = spot(u, v); tags.push({ age, name, x, y }); };
  FLEET.forEach(([age, t], i) => put(t, age, (i - (FLEET.length - 1) / 2) * 4.5, SEA)); row(0, 'Ships', -24, SEA + 4.4);
  ROWS.forEach(([age, name, gap, who], j) => { const all = who.split(' '), v = FIRST + j * DEEP; all.forEach((t, i) => put(t, age, (i - (all.length - 1) / 2) * gap, v)); row(age, name, -(all.length + 1) / 2 * gap - 1.2, v); });
  return { land: field(terrain, 'Every unit', placed), tags, ages: paradeAges };
}

/** Before they are set down: player 1 lives in the first age, player 8 in the last, and each has studied all that his age knows. */
function paradeAges(S) { S.players.forEach((P, i) => study(P, i + 1)); }
const study = (P, age) => { P.charter = age; P.techs = {}; P.stats = {}; for (const [t, d] of Object.entries(TECHS)) if ((d.charter || 1) <= age) P.techs[t] = true; };

/** The names under them. */
export function paradeNames(S, view, tags, root) {
  const box = el('div.parade'); root.prepend(box); for (const e of S.ents) if (e.unit) { const a = Math.PI / 4 - 0.35; e.dx = Math.sin(a); e.dy = Math.cos(a); } else { const t = tags.find((o) => o.as && o.tx === e.tx && o.ty === e.ty); if (t) e.as = t.as; }
  for (const t of tags) if (t.t && t.t !== 'relic') t.who = S.ents.find((e) => e.unit && e.type === t.t && e.p === (UNITS[t.t].cls === 'beast' && t.t !== 'sheep' ? -1 : t.p) && Math.hypot(e.x - t.x, e.y - t.y) < 0.05);
  for (const t of tags) { t.el = t.house ? el('span' + (t.borrowed ? '.missing' : ''), nameOf(S, 0, t.house) + (t.also ? ', ' + nameOf(S, 0, t.also) : ''), t.also ? '' : el('i', `${BUILDINGS[t.house].size} × ${BUILDINGS[t.house].size}`), t.borrowed ? el('small', 'still to make') : '') : t.t ? el('span', t.t === 'relic' ? 'Relic' : nameOf(S, t.p, t.t)) : el('b', t.name || CHARTERS[t.age].name); box.append(t.el); }
  if (tags.some((t) => t.t)) fetch(at('models/folk.json')).then((r) => r.json()).then(({ figures }) => { for (const t of tags) if (t.t && !(t.p < 4 && t.t in figures) && !(lookOf(t.t, t.t === 'relic' ? 0 : stat(S, t.p, t.t).tier || 0, S.players[t.p].charter, 0) in figures)) { t.el.append(el('small', 'stand-in')); t.el.classList.add('missing'); } }, () => {});
  const grid = squares(S.ents.filter((e) => !e.unit).map((e) => ({ x: e.tx + e.size / 2, y: e.ty + e.size / 2, w: e.size, d: e.size, wet: e.type === 'harbour' || e.type === 'fishtrap' })), (x, y) => view.land.heightAt(x, y)); view.scene.add(grid);
  return { mark(on) { grid.visible = on; box.classList.toggle('bare', !on); }, draw() { const eye = view.eye, k = eye.tile; box.style.fontSize = Math.max(8.5, Math.min(17, k * 0.33)) + 'px'; for (const t of tags) { const { x: tx, y: ty } = t.who || t, air = UNITS[t.t]?.air, d = air ? 1.7 : t.t ? 0.62 : 0, p = eye.screen(tx + d * Math.sin(eye.yaw), Math.max(0, view.land.heightAt(tx, ty)) + (air ? 2.7 : 0), ty + d * Math.cos(eye.yaw)), on = p.ahead && p.x > -80 && p.y > -30 && p.x < innerWidth + 80 && p.y < innerHeight + 30; t.el.style.display = on ? '' : 'none'; if (on) t.el.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,${t.t || t.house ? 0 : -60}%)`; } }, stop() { box.remove(); grid.removeFromParent(); } };
}

const TURN = 1.25, DEEDS = [['stand', 'Stand', 'hold'], ['walk', 'Walk', 'boot'], ['fight', 'Attack', 'sword']], STATES = [['whole', 'Whole', 'home'], ['hurt', 'Damaged', 'brick'], ['burn', 'Burning', 'fire'], ['down', 'Collapsed', 'raze']], LEFT = { whole: 1, hurt: 0.51, burn: 0.2 };
/** What they do: the units stand, walk in rings so that one sees them from every side, or fight; the houses are whole, damaged, on fire or in ruins. All of it as it is in a match. */
export function paradeLife(S, view, root, ui, houses, kept = {}) {
  let deed = kept.deed || 'stand', state = 'whole', last = S.tick, round = 0, falling = []; const units = S.ents.filter((e) => e.unit).map((e) => ({ e, x: e.x, y: e.y, dx: e.dx, dy: e.dy, next: 0, st: stat(S, Math.max(0, e.p), e.type) })), built = S.ents.filter((e) => !e.unit); S.keep = true; view.eye.shake = () => {};
  S.cal = { len: S.cal.len.map((v) => v * 20), from: S.cal.from.map((v) => v * 20), year: S.cal.year * 20 }; // the summer lasts, however long one looks
  const pose = (e, a) => { if (e.act !== a) { e.act = a; e.actAt = S.tick; } }, gone = (e) => { S.ents = S.ents.filter((o) => o !== e); S.byId.delete(e.id); mark(e, 0); S.events.push({ k: 'fall', id: e.id, p: e.p, type: e.type, x: e.x, y: e.y, size: e.size }); };
  const mark = (e, v) => { for (let j = 0; j < e.size; j++) for (let i = 0; i < e.size; i++) S.at[(e.ty + j) * S.N + e.tx + i] = v; };
  function become(k) { state = k; falling = []; if (k === 'down') { falling = built.filter((e) => S.byId.has(e.id)).map((e) => ({ e, at: S.tick + 2 + Math.floor(Math.random() * 34) })); return; } for (const e of built) { if (!S.byId.has(e.id)) { S.ents.push(e); S.byId.set(e.id, e); mark(e, e.id); } e.hp = stat(S, e.p, e.type).hp * LEFT[k]; e.hitAt = -999; } }
  function strike(q) {
    const { e, st } = q; if (e.type === 'friar') { q.next = S.tick + 44; S.events.push({ k: 'preach', x: e.x, y: e.y }); return; } if (!st.atk) { q.next = 1e12; return; } const l = Math.hypot(e.dx, e.dy) || 1, far = (st.range || 0) >= 2, d = far ? Math.min(3.4, Math.max(2.2, st.range * 0.5)) : 0.5 + e.r, x = e.x + e.dx / l * d, y = e.y + e.dy / l * d;
    q.next = S.tick + Math.round(Math.max(0.5, Math.min(st.rate, 4.5)) * 20); if (st.burst) { q.next = S.tick + 100; S.events.push({ k: 'land', kind: 'blast', x, y }); return; } e.act = 'hit'; e.actAt = S.tick; if (st.packs) e.up = st.packs; if (far) { loose(S, e, st, null, x, y); S.events.push({ k: 'shoot', id: e.id, kind: firesOf(st), x: e.x, y: e.y }); } else S.events.push({ k: 'clash', kind: st.cls, x, y, stone: false });
  }
  const group = (cls, title, list, now, act) => { const box = el('div.deeds.oak.' + cls, el('b', title)); for (const [k, label, ic] of list) { const b = press(el('button' + (k === now ? '.on' : ''), icon(ic), el('span', label)), () => { ui('tap'); for (const o of box.querySelectorAll('button')) o.classList.toggle('on', o === b); act(k); }); box.append(b); } box.style.pointerEvents = 'auto'; root.append(box); return box; };
  const boxes = [group('those', 'Units', DEEDS, deed, (k) => { deed = kept.deed = k; if (k === 'walk') round = 0; for (const q of units) q.next = S.tick + Math.floor(Math.random() * 26); })]; if (houses) boxes.push(group('these', 'Buildings', STATES, state, become));
  return {
    step(dt) {
      dt = Math.min(dt, 0.1); round += dt * TURN; for (const q of units) { const { e, st } = q, v = Math.max(0.8, st.speed || 1);
        if (deed === 'walk') { const r = Math.min(1.5, Math.max(0.75, v / TURN)), a = Math.atan2(q.dx, q.dy) + round, a0 = a - round, gx = q.x + r * (Math.cos(a0) - Math.cos(a)), gy = q.y + r * (Math.sin(a) - Math.sin(a0)), k = Math.min(1, dt * 6); e.x += (gx - e.x) * k; e.y += (gy - e.y) * k; e.dx = Math.sin(a); e.dy = Math.cos(a); pose(e, 'walk'); }
        else { const dx = q.x - e.x, dy = q.y - e.y, d = Math.hypot(dx, dy), s = v * 1.2 * dt; if (d > 0.03) { const k = Math.min(1, s / d); e.x += dx * k; e.y += dy * k; if (d > 0.1) { e.dx = dx / d; e.dy = dy / d; } pose(e, 'walk'); } else { e.x = q.x; e.y = q.y; e.dx = q.dx; e.dy = q.dy; if (deed === 'stand') { if (e.act !== 'hit' || S.tick - e.actAt > 20) pose(e, 'idle'); } else if (S.tick >= q.next) strike(q); else if (e.act !== 'hit' || S.tick - e.actAt > Math.max(16, st.rate * 20)) pose(e, 'idle'); } }
        e.px = e.x; e.py = e.y; }
      if (S.tick === last) return; if (S.tick < last || S.tick > last + 200) { S.shots = []; for (const q of units) q.next = S.tick; } last = S.tick; falling = falling.filter((f) => { if (S.tick < f.at) return true; gone(f.e); return false; });
      S.shots = S.shots.filter((o) => { if (S.tick < o.end) return true; S.events.push({ k: 'land', kind: o.kind, x: o.x1, y: o.y1 }); return false; }); if (S.events.length) { view.news(S.events); S.events = []; }
    },
    stop() { for (const b of boxes) b.remove(); },
  };
}
