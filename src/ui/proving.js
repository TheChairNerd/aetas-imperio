// The proving ground: every weapon of the game to set off wherever one likes, among trees and houses of all ages. The rules are those of a match, so trees really fall and
// walls really break; only nobody plays, and time can be slowed down. ?proving opens it at once; from the map editor it also takes the land one is painting.
import { el, clear, press, icon } from './dom.js';
import { createSim, step, addUnit, addBuilding, stat, loose } from '../sim/sim.js';
import { UNITS, BUILDINGS, CHARTERS, TPS } from '../sim/data.js';
import { NUKES, SIX, LINES, raze, safe, DOORS } from '../sim/state.js';
import { TOWNS, A, B, provingLand } from '../campaign/ground.js';
import { TEAM } from '../view/shared.js';
import { lookOf } from '../view/troops.js';
import { createView } from '../view/view.js';
import { createInput } from './input.js';
import { save, me as mind } from '../store.js';

const GUN = 8, FAR = [[-0.92, 0.39], [0.39, -0.92]];
/** What there is to set off. by: who fires it in a match, pic: whose picture it wears, r: how far it reaches, f: how many hits fall at once. */
const WEAPONS = [
  { id: 'stone', name: 'Trebuchet stone', by: 'stonecaster', f: 2 }, { id: 'ball', name: 'Cannonball', by: 'bombard', f: 2 }, { id: 'powder', name: 'Powder keg', pic: 'petard', r: 2.4 }, { id: 'shell', name: 'Artillery shell', by: 'fieldgun', f: 3 },
  { id: 'thermo', name: 'Thermobaric bomb', by: 'bomber' }, { id: 'small', name: 'Small nuke', pic: 'submarine', r: SIX.r }, { id: 'six', name: 'Six small nukes', pic: 'submarine', tier: 1, r: SIX.area + SIX.r }, ...['ws', 'co', 'fm'].map((k) => ({ id: k, name: NUKES[k].name, house: k, r: NUKES[k].r })),
], PACE = [[1, 'Full speed'], [0.4, 'Slow'], [0.12, 'Very slow'], [0, 'Stopped']], SEASON = [['spring', 'Spring'], ['summer', 'Summer'], ['autumn', 'Autumn'], ['winter', 'Winter']];

const seats = () => [...TOWNS.map(([, age, realm, line], i) => ({ realm, line, age, team: 0, hue: i })), { realm: 'aldermark', line: 'fm', age: 8, team: 1, hue: 1 }];
/** The same for a land from the map editor: everybody lives in the latest age that something on it belongs to. */
const seatsOf = (land) => { const age = Math.max(3, ...(land.placed || []).map((e) => (Array.isArray(e) ? 0 : (BUILDINGS[e.t] || UNITS[e.t])?.charter || 1))); return [...Array.from({ length: 8 }, (_, i) => ({ realm: ['aldermark', 'korrund', 'vessany', 'oyuun'][i % 4], line: ['ws', 'co', 'fm'][i % 3], age, team: 0, hue: i })), { realm: 'aldermark', line: 'fm', age: 8, team: 1, hue: 1 }]; };
export const provingSeats = (land) => (land ? seatsOf(land) : seats());

/** land: a land from the map editor in the form it is kept in, or nothing for the ground made for it. acts: { leave() } */
export function createProving({ stage, root, menus, pictures = null, sound = null, land = null, acts }) {
  const own = !!land, L = land || provingLand(), P = provingSeats(land), live = el('div.hud.maker.proving'), ui = (t) => sound?.ui(t), canvas = stage.renderer.domElement; live.style.cssText = 'position:absolute;inset:0;pointer-events:none'; root.append(live);
  let S, view, eye, input = null, stopped = false, owed = 0, weapon = WEAPONS[3], many = false, pace = 0, season = 1, over = null, soon = [], cmds = [], extra = [], planes = [], doors = false;
  const rnd = (w) => (Math.random() - 0.5) * 2 * w;

  function build() {
    const at = eye ? { ...eye.want } : null; input?.dispose(); view?.dispose(); soon = []; cmds = []; extra = []; planes = []; owed = 0; doors = false;
    S = createSim({ seed: 46, land: L, age: 8, tale: { season }, players: P }); S.hush = true;
    if (!S.bare) S.starts.slice(0, GUN).forEach((s, i) => { if (S.ents.some((e) => e.p === i && e.type === 'hall')) return; for (let y = s.y - 2; y < s.y + 2; y++) for (let x = s.x - 2; x < s.x + 2; x++) S.nodeK[y * S.N + x] = 0; addBuilding(S, i, 'hall', s.x - 2, s.y - 2, true); });
    for (const e of S.ents) if (e.unit) { e.stance = 3; const a = (e.x * 7.3 + e.y * 3.1) % 6.28; e.dx = Math.sin(a); e.dy = Math.cos(a); }
    view = createView(stage, S, 0, { all: true }); eye = view.eye; eye.far = 78; eye.whole = own; for (const k of ['shell', 'vapour', 'nuke', 'crash']) view.fx.fetch(k);
    if (at) { Object.assign(eye.want, at); Object.assign(eye.cur, at); } else if (own) eye.jump(S.N / 2, S.N / 2, Math.min(60, S.N * 0.45)); else eye.jump(A + 1, A + 1, 30);
    input = createInput(canvas, eye, g); Object.assign(window, { proving: api });
  }

  // ── the weapons ──
  const reach = (w) => w.r || stat(S, GUN, w.by).splash || 1;
  /** A charge that burns where it lies: the same as a petard, only that nobody has to carry it there. */
  function charge(x, y, R, force) { for (const e of S.ents) { if (e.hp <= 0 || e.in || e.under) continue; const dx = Math.max(0, Math.abs(e.x - x) - (e.unit ? e.r : e.size / 2)), dy = Math.max(0, Math.abs(e.y - y) - (e.unit ? e.r : e.size / 2)), d = Math.sqrt(dx * dx + dy * dy) / R; if (d > 1) continue; e.hp -= force * (1 - 0.6 * d) * (!e.unit && safe(e) ? DOORS.hit : 1); e.hitAt = S.tick; if (e.hp <= 0) extra.push({ k: e.unit ? 'die' : 'fall', id: e.id, p: e.p, type: e.type, x: e.x, y: e.y, dx: e.dx, dy: e.dy, size: e.size }); } raze(S, x, y, R * 0.6); extra.push(...S.events.splice(0)); extra.push({ k: 'land', kind: 'blast', x, y }); }
  const nuke = (x, y, kind, small, at = S.tick) => { const m = { id: S.nextId++, p: GUN, kind, small, x, y, hx: x, hy: y, from: [x - 26, y + 6], at, end: at + (small ? 62 : 74), r: small ? SIX.r : NUKES[kind].r }; S.nukes.push(m); return m; };
  function fire(x, y, w = weapon) {
    const [dx, dy] = FAR[Math.random() < 0.5 ? 0 : 1]; if (w.id === 'powder') charge(x, y, w.r, 420); else if (w.id === 'thermo') { const u = addUnit(S, GUN, 'bomber', x + dx * 5, y + dy * 5); u.stance = 3; u.dx = -dx; u.dy = -dy; u.order = { k: 'shell', x, y }; planes.push({ u, to: [x - dx * 30, y - dy * 30], gone: S.tick + 260 }); }
    else if (w.id === 'small') { const m = nuke(x, y, 'fm', true); extra.push({ k: 'launch', p: GUN, id: m.id, x, y, r: m.r, end: m.end, from: m.from, n: 1 }); }
    else if (w.id === 'six') { let m; for (let i = 0; i < SIX.n; i++) { const a = i / SIX.n * 6.283 + rnd(0.3), q = SIX.area * (i ? 0.62 + Math.random() * 0.38 : 0.1); m = nuke(x + Math.cos(a) * q, y + Math.sin(a) * q, 'fm', true, S.tick + i * 9); } extra.push({ k: 'launch', p: GUN, id: m.id, x, y, r: w.r, end: m.end, from: m.from, n: SIX.n }); }
    else if (NUKES[w.id]) { const m = nuke(x, y, w.id, false); extra.push({ k: 'launch', p: GUN, id: m.id, x, y, r: m.r, end: m.end, from: m.from }); }
    else loose(S, { x: x + dx * 9, y: y + dy * 9, id: 0, p: GUN, type: w.by, hp: 1 }, stat(S, GUN, w.by), null, x, y, w.f || 1);
  }
  const light = (w) => !NUKES[w.id] && w.id !== 'six', wide = () => (many && light(weapon) ? reach(weapon) + 4 : reach(weapon));
  /** One hit, or a barrage of them all around. */
  function order(px, py) {
    const q = eye.ground(px, py); if (!q || q.x < 0 || q.y < 0 || q.x >= S.N || q.y >= S.N) return; if (pace === PACE.length - 1) { pace = 0; draw(); } ui('set'); aims.push({ x: q.x, y: q.y, r0: wide(), at: performance.now() });
    if (!many || !light(weapon)) { fire(q.x, q.y); return; } const heavy = weapon.id === 'thermo' || weapon.id === 'small', n = heavy ? 4 : 10; for (let i = 0; i < n; i++) { const a = i * 2.4, d = Math.sqrt((i + 0.4) / n) * 4.4; soon.push({ at: S.tick + i * (heavy ? 14 : 6) + Math.floor(Math.random() * 4), x: q.x + Math.cos(a) * d, y: q.y + Math.sin(a) * d, w: weapon }); }
  } const aims = [];

  const g = {
    plan: null, lasso: false, edges: false, pans: true, hover(x, y) { over = x == null ? null : [x, y]; }, tap: order, long: order, right() {}, box() {}, take() {},
    key(e) { const k = e.key.toLowerCase(); if (k === 'escape') { menu(); return true; } if (k === ' ') { pace = pace ? 0 : 1; draw(); return true; } if (k === 'r') { again(); return true; } if (k === 'b') { many = !many; draw(); return true; } const w = WEAPONS[(+k || 10) - 1]; if (/^\d$/.test(k) && w) { weapon = w; draw(); return true; } return false; },
  };

  // ── buttons ──
  const put = (e) => { e.style.pointerEvents = 'auto'; live.append(e); return e; }, tools = put(el('div.tools')), brush = put(el('div.brush.oak')), top = put(el('div.top')), places = put(el('div.sets.oak')), btn = (ic, label, f, cls = '') => press(el('button.btn' + cls, { title: label, 'aria-label': label }, icon(ic)), () => { ui('tap'); f(); });
  const drawn = new Map(), picture = (w) => { let im = drawn.get(w.id); if (im) return im; im = el('img', { alt: '', draggable: false }); drawn.set(w.id, im); const t = w.by || w.pic; (w.house ? pictures?.house('missiles', 'aldermark', { ws: 3, co: 1, fm: 0 }[w.house], 7, w.house) : pictures?.unit(t, TEAM[1], lookOf(t, w.tier || 0, UNITS[t].charter || 1)))?.then((u) => { if (u) im.src = u; }, () => {}); return im; };
  const again = () => { ui('set'); build(); draw(); };
  function draw() {
    const across = tools.scrollLeft, down = tools.scrollTop; clear(tools); for (const w of WEAPONS) tools.append(press(el('button.swatch.arm' + (w === weapon ? '.on' : ''), { title: w.name, 'aria-label': w.name }, el('span.pic', picture(w)), el('small', w.name)), () => { weapon = w; ui('tap'); draw(); })); tools.scrollLeft = across; tools.scrollTop = down; tools.querySelector('.on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    clear(brush); const word = (label, on, f, note) => press(el('button.btn.word' + (on ? '.on' : ''), { title: note || label }, label), () => { ui('tap'); f(); draw(); }); brush.append(word(many ? 'Barrage' : 'One hit', many, () => { many = !many; }, 'One hit or many'), word(PACE[pace][1], pace > 0, () => { pace = (pace + 1) % PACE.length; }, 'How fast time runs'));
    if (S.ents.some((b) => !b.unit && P[b.p]?.line === 'co' && P[b.p].age > 7)) brush.append(word(doors ? 'Doors closed' : 'Doors open', doors, () => { doors = !doors; P.forEach((q, i) => { if (q.line === 'co' && q.age > 7) cmds.push({ k: 'hide', p: i, all: true, on: doors }); }); }, 'The blast doors of the communists'));
    clear(top).append(btn('again', 'Build everything up again', again), btn(mind.hushed ? 'musicoff' : 'music', mind.hushed ? 'Music is off' : 'Music is on', () => { save({ hushed: !mind.hushed }); sound?.hush(!!mind.hushed); draw(); }), btn(SEASON[season][0], 'Season', () => { season = (season + 1) % 4; again(); }), btn('menu', 'Menu', menu));
    clear(places); places.style.display = own ? 'none' : ''; if (!own) for (const [, age, , , x, y, name] of [...TOWNS, [0, 0, 0, 0, B - 5, B, 'Forest']]) places.append(press(el('button', LINES[name]?.names[8] || name || CHARTERS[age].name), () => { ui('tap'); eye.glide(x, y); }));
  }
  function menu() { menus.over('Proving ground', (shut) => el('div.col', { style: { minWidth: 'min(420px, 80vw)' } }, el('p', { style: { margin: '0 0 4px' } }, 'Choose a weapon and tap the ground. Everything behaves as in a match.'), menus.long('Go on', shut, '.gold', 'play'), menus.long('Build everything up again', () => { shut(); again(); }, '', 'again'), menus.long('Back to the map editor', () => { shut(); acts.leave(); }, '', 'left'))); }

  /** One step of the simulation, and what goes on around it. */
  function turn() {
    for (const q of soon.filter((o) => S.tick >= o.at)) fire(q.x, q.y, q.w); soon = soon.filter((o) => S.tick < o.at); step(S, cmds.splice(0)); const news = [...extra.splice(0), ...S.events];
    for (const q of planes) { const { u, to } = q; if (!q.done && news.some((e) => e.k === 'shoot' && e.id === u.id)) { q.done = true; q.gone = S.tick + 150; } if (q.done && u.order.k !== 'move') u.order = { k: 'move', x: Math.min(S.N - 1, Math.max(1, to[0])), y: Math.min(S.N - 1, Math.max(1, to[1])), fx: to[0] | 0, fy: to[1] | 0 }; if (S.tick > q.gone) { S.ents = S.ents.filter((e) => e !== u); S.byId.delete(u.id); } } planes = planes.filter((q) => S.tick <= q.gone);
    view.news(news); sound?.told(S, news, 0, view);
  }
  const api = {
    get S() { return S; }, get view() { return view; }, get stopped() { return stopped; }, WEAPONS, fire(id, x, y) { fire(x, y, WEAPONS.find((w) => w.id === id)); }, set pace(k) { pace = k; draw(); }, set many(v) { many = v; draw(); }, pick(id) { weapon = WEAPONS.find((w) => w.id === id); draw(); }, again, TPS,
    frame(dt) {
      if (stopped) return; owed += Math.min(dt, 0.25) * TPS * PACE[pace][0]; let n = 0; while (owed >= 1) { turn(); owed--; if (++n > 8) { owed = 0; break; } } input?.update(dt); const t = performance.now(), rings = []; for (let i = aims.length - 1; i >= 0; i--) { const u = (t - aims[i].at) / 700; if (u >= 1) aims.splice(i, 1); else rings.push({ x: aims[i].x, y: aims[i].y, r: aims[i].r0 * (1.12 - u * 0.12), c: [0.85 * (1 - u), 0.10, 0.03] }); }
      if (over) { const q = eye.ground(...over); if (q) rings.push({ x: q.x, y: q.y, r: wide(), c: [0.9, 0.42, 0.10] }); } view.draw(dt, Math.min(0.999, owed), new Set(), rings); sound?.update?.(dt, S, view, 0);
    },
    stop() { if (stopped) return; stopped = true; sound?.hush(false); input?.dispose(); live.remove(); view.dispose(); },
  };
  sound?.hush(!!mind.hushed); build(); draw(); return api;
}
