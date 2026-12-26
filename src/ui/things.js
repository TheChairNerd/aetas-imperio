// Buildings, troops, animals and relics set down by hand in the map editor. They are real things of the simulation, so they look just as they will in the match.
import { el, clear, press, icon } from './dom.js';
import { TEAM } from '../view/shared.js';
import { UNITS, BUILDINGS } from '../sim/data.js';
import { addUnit, addBuilding } from '../sim/sim.js';
import { T, K } from '../sim/map.js';
import { lookOf } from '../view/troops.js';
import { TABS } from './words.js';
import { SCENERY, isProp, sceneryAge } from '../blocks/props.js';

const WET = (t) => t === T.RIVER || t === T.LAKE, kinds = (f) => Object.keys(UNITS).filter((k) => f(UNITS[k])), GROUPS = [
  ...TABS.map(([n, list]) => [n, list]), ['Troops', kinds((u) => !u.sea && !u.air && u.cls !== 'beast' && (u.charter || 1) < 5)], ['Later', kinds((u) => !u.sea && u.cls !== 'beast' && (u.air || (u.charter || 1) > 4))], ['Ships', kinds((u) => u.sea)], ['Wild', [...kinds((u) => u.cls === 'beast'), 'relic']], ['Scenery', Object.keys(SCENERY).map((k) => 'x.' + k)],
];
const nameOf = (t) => (isProp(t) ? SCENERY[t.slice(2)] : t === 'relic' ? 'Relic' : (UNITS[t] || BUILDINGS[t]).name), LINE = { wall: 1, palisade: 1, field: 1, gate: 1 };

/** ed: { S(), view(), pictures, turnTo, copies(), touch(rect), say, ui } */
export function createThings(ed) {
  let list = [], owner = 0, group = 0, type = 'cottage', open = false; const box = el('div.things.oak');
  const size = (t) => BUILDINGS[t]?.size || 0, tiles = (e) => { const n = size(e.t), out = []; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) out.push([e.x + i, e.y + j]); return out; };
  function fits(t, x, y) {
    const S = ed.S(), N = S.N, B = BUILDINGS[t]; if (isProp(t)) return x > 1 && y > 1 && x < N - 1 && y < N - 1 && !S.at[(y | 0) * N + (x | 0)] && !S.nodeK[(y | 0) * N + (x | 0)] && !list.some((e) => isProp(e.t) && Math.hypot(e.x - x, e.y - y) < 0.35); if (!B) { if (x < 0.5 || y < 0.5 || x > N - 0.5 || y > N - 0.5) return false; const k = (y | 0) * N + (x | 0), g = S.terrain[k], u = UNITS[t]; return u?.air || (u?.sea ? WET(g) : !WET(g) && g !== T.ROCK) && !S.solid[k]; }
    let wet = 0; const n = B.size; if (x < 1 || y < 1 || x + n >= N || y + n >= N) return false; for (let j = y; j < y + n; j++) for (let i = x; i < x + n; i++) { const k = j * N + i, g = S.terrain[k]; if (S.at[k]) return false; if (WET(g)) wet++; else if (B.afloat || (g > 1 && g !== T.SAND)) return false; }
    return B.afloat ? wet === n * n : B.shore ? wet > 2 && wet < n * n - 1 : !wet;
  }
  const show = () => { ed.S().props = list.filter((e) => isProp(e.t)); ed.view()?.scenery.redo(); };
  function stand(e) { const S = ed.S(); if (isProp(e.t)) { show(); return; } if (e.t === 'relic') { S.relics.push({ id: S.relics.length + 1, x: e.x, y: e.y, by: 0, in: 0 }); return; } if (size(e.t)) { for (const [x, y] of tiles(e)) S.nodeK[y * S.N + x] = 0; e.id = addBuilding(S, e.p, e.t, e.x, e.y, true).id; } else { const u = addUnit(S, UNITS[e.t].cls === 'beast' && e.t !== 'sheep' ? -1 : e.p, e.t, e.x, e.y), a = ((e.x * 7.3 + e.y * 3.1) % 6.28); u.dx = Math.sin(a); u.dy = Math.cos(a); e.id = u.id; } }
  function away(e) { const S = ed.S(); if (isProp(e.t)) { S.props = (S.props || []).filter((o) => o !== e); ed.view()?.scenery.redo(); return; } if (e.t === 'relic') { S.relics = S.relics.filter((r) => r.x !== e.x || r.y !== e.y); return; } S.ents = S.ents.filter((o) => o.id !== e.id); S.byId.delete(e.id); if (size(e.t)) for (const [x, y] of tiles(e)) { S.at[y * S.N + x] = 0; S.solid[y * S.N + x] = 0; } }
  const add = (e) => { if (list.length > 1100 || !fits(e.t, e.x, e.y)) return false; list.push(e); stand(e); if (size(e.t)) ed.touch(e.x, e.y, e.x + size(e.t) - 1, e.y + size(e.t) - 1); return true; };
  /** Sets one down at this point, and its counterparts for the other sides. */
  function put(x, y) {
    const S = ed.S(), n = size(type), N = S.N, m = ed.copies(); let some = false; if (n) { x = Math.round(x - n / 2); y = Math.round(y - n / 2); } else if (type === 'relic') { x = Math.floor(x) + 0.5; y = Math.floor(y) + 0.5; } else { x = Math.round(x * 10) / 10; y = Math.round(y * 10) / 10; }
    for (let i = 0; i < m; i++) { const [u, v] = i === 0 ? [x, y] : i === 1 ? [N - x - n, N - y - n] : i === 2 ? [N - y - n, x] : [y, N - x - n], p = isProp(type) || owner < 0 ? -1 : m === 1 ? owner : owner - (owner % m) + (owner + i) % m; if (p < Math.max(2, S.starts.length) && add({ t: type, p, x: u, y: v })) some = true; } return some;
  }
  return {
    box, get list() { return list; }, get line() { return !size(type) || !!LINE[type]; }, get reach() { return size(type) ? size(type) / 2 : 0.45; }, get tint() { return owner < 0 || isProp(type) ? null : TEAM[owner % 8]; }, get step() { return size(type) || (type === 'relic' ? 3 : isProp(type) ? 1.6 : 0.9); }, put,
    /** Everything new: after opening a land, or after taking a stroke back. */
    set(L) { const S = ed.S(); S.ents = []; S.byId.clear(); S.at.fill(0); S.solid.fill(0); S.relics = []; S.props = []; list = []; for (const e of L || []) if ((e.t === 'relic' || isProp(e.t) || Object.hasOwn(UNITS, e.t) || Object.hasOwn(BUILDINGS, e.t)) && e.p < 8 && (size(e.t) ? e.p >= 0 : true)) { const o = { t: e.t, p: e.p, x: size(e.t) ? Math.floor(e.x) : e.x, y: size(e.t) ? Math.floor(e.y) : e.y }; if (fits(o.t, o.x, o.y)) { list.push(o); stand(o); } } },
    copy: () => list.map(({ t, p, x, y }) => ({ t, p, x, y })),
    /** Takes away what lies under the brush; true when something went. */
    clear(x, y, r) { const gone = list.filter((e) => { const n = size(e.t) / 2; return Math.hypot(e.x + n - x, e.y + n - y) < r + n * 0.8; }); gone.forEach(away); if (gone.length) list = list.filter((e) => !gone.includes(e)); return gone.length > 0; },
    /** After the ground has changed: what can no longer stand there goes, buildings settle anew. */
    settle(x0, y0, x1, y1) { const near = list.filter((e) => { const n = size(e.t) || 1; return e.x + n >= x0 - 1 && e.y + n >= y0 - 1 && e.x <= x1 + 1 && e.y <= y1 + 1; }); for (const e of near) { away(e); if (fits(e.t, e.x, e.y)) stand(e); else list = list.filter((o) => o !== e); } },
    show(on) { open = on; box.style.display = on ? '' : 'none'; if (on) this.draw(); },
    draw() {
      if (!open) return; const S = ed.S(), many = Math.max(2, S.starts.length), plain = GROUPS[group][0] === 'Scenery', wild = plain || GROUPS[group][0] === 'Wild'; if (owner >= many) owner = 0;
      const top = box.querySelector('.list')?.scrollTop || 0; clear(box); box.append(el('div.owners', Array.from({ length: many }, (_, i) => press(el('button' + (i === owner ? '.on' : ''), { 'aria-label': 'Player ' + (i + 1), title: 'Player ' + (i + 1), style: { background: '#' + TEAM[i % 8].getHexString() } }, String(i + 1)), () => { owner = i; ed.ui('tap'); this.draw(); }))),
        el('div.kinds', GROUPS.map(([n], i) => press(el('button' + (i === group ? '.on' : ''), n), () => { group = i; if (!GROUPS[i][1].includes(type)) type = GROUPS[i][1][0]; ed.ui('tap'); this.draw(); }))),
        el('div.list', GROUPS[group][1].map((t) => { const im = el('img', { alt: '', draggable: false }), c = wild && t !== 'sheep' ? null : TEAM[owner % 8]; if (t === 'relic') im.style.display = 'none'; else (plain ? ed.pictures?.thing(t, sceneryAge(t.slice(2))) : UNITS[t] ? ed.pictures?.unit(t, c, wild ? t : lookOf(t, 0, UNITS[t].charter || 1)) : ed.pictures?.house(t, ed.S().players[owner]?.realm || 'aldermark', owner % 8, Math.max(ed.S().players[owner]?.charter || 1, BUILDINGS[t].charter || 1)))?.then((u) => { if (u) im.src = u; }); return press(el('button.thing' + (t === type ? '.on' : ''), { title: nameOf(t), 'aria-label': nameOf(t), style: { touchAction: 'pan-y' } }, im, t === 'relic' ? icon('relic') : null, el('small', nameOf(t))), () => { type = t; ed.ui('tap'); this.draw(); }); }))); box.querySelector('.list').scrollTop = top;
    },
  };
}
void K;
