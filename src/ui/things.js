// Buildings, troops, animals and relics set down by hand in the map editor. They are real things of the simulation, so they look just as they will in the match.
import { el, press, icon } from './dom.js';
import { TEAM } from '../view/shared.js';
import { UNITS, BUILDINGS } from '../sim/data.js';
import { addUnit, addBuilding } from '../sim/sim.js';
import { T, abyss, K } from '../sim/map.js'; import { MOST } from '../sim/seats.js';
import { lookOf } from '../view/troops.js';
import { TABS } from './words.js';
import { SCENERY, isProp, sceneryAge } from '../blocks/props.js';
import { STONES, GREENS, SIZES, TURNS, isNature, natureName, closes } from '../sim/nature.js';

const WET = (t) => t === T.RIVER || abyss(t), kinds = (f) => Object.keys(UNITS).filter((k) => !UNITS[k].hero && f(UNITS[k])), GROUPS = [
  ...TABS.map(([n, list]) => [n, list]), ['Troops', kinds((u) => !u.sea && !u.air && u.cls !== 'beast' && (u.charter || 1) < 5)], ['Later', kinds((u) => !u.sea && u.cls !== 'beast' && (u.air || (u.charter || 1) > 4))], ['Ships', kinds((u) => u.sea)], ['Wild', [...kinds((u) => u.cls === 'beast'), 'relic']], ['Rocks', Object.keys(STONES).map((k) => 'n.' + k)], ['Plants', Object.keys(GREENS).map((k) => 'n.' + k)], ['Scenery', Object.keys(SCENERY).map((k) => 'x.' + k)],
];
const nameOf = (t) => (isNature(t) ? natureName(t) : isProp(t) ? SCENERY[t.slice(2)] : t === 'relic' ? 'Relic' : (UNITS[t] || BUILDINGS[t]).name), LINE = { wall: 1, palisade: 1, field: 1, gate: 1, rail: 1 };

/** ed: { S(), view(), pictures, turnTo, copies(), touch(rect), say, ui } */
export function createThings(ed) {
  let list = [], owner = 0, group = 0, type = 'cottage', open = false, /* for rocks and plants: which way (-1 = as it falls) and how big */ way = -1, big = 2, luck = 1;
  const size = (t) => BUILDINGS[t]?.size || 0, tiles = (e) => { const n = size(e.t), out = []; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) out.push([e.x + i, e.y + j]); return out; };
  /** The ground that rocks keep for themselves: nobody walks or builds there. */
  const held = () => { const N = ed.S().N, out = new Set(); for (const e of list) if (isNature(e.t)) for (const k of closes(e, N)) out.add(k); return out; };
  function fits(t, x, y, more = {}) {
    const S = ed.S(), N = S.N, B = BUILDINGS[t]; if (isNature(t)) { const mine = closes({ t, x, y, a: 0, s: 10, ...more }, N), taken = new Set(mine); for (const k of taken) if (S.at[k] || S.nodeK[k]) return false; if (taken.size && (S.starts.some((s) => Math.hypot(s.x - x, s.y - y) < 6) || list.some((e) => !isProp(e.t) && !size(e.t) && taken.has((e.y | 0) * N + (e.x | 0))))) return false; } else if (B || UNITS[t]) { const h = held(), n = B?.size || 1; if (h.size && !UNITS[t]?.air) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (h.has(((y | 0) + j) * N + (x | 0) + i)) return false; }
    if (isProp(t)) return x > 1 && y > 1 && x < N - 1 && y < N - 1 && !S.at[(y | 0) * N + (x | 0)] && !S.nodeK[(y | 0) * N + (x | 0)] && !list.some((e) => isProp(e.t) && Math.hypot(e.x - x, e.y - y) < 0.35); if (!B) { if (x < 0.5 || y < 0.5 || x > N - 0.5 || y > N - 0.5) return false; const k = (y | 0) * N + (x | 0), g = S.terrain[k], u = UNITS[t]; return u?.air || (u?.sea ? WET(g) || g === T.REEDS : !WET(g) && g !== T.ROCK) && !S.solid[k]; }
    let wet = 0; const n = B.size; if (x < 1 || y < 1 || x + n >= N || y + n >= N) return false; for (let j = y; j < y + n; j++) for (let i = x; i < x + n; i++) { const k = j * N + i, g = S.terrain[k]; if (S.at[k]) return false; if (t === 'railbridge') return g === T.RIVER || g === T.REEDS; if (WET(g)) wet++; else if (B.afloat || (g > 1 && g !== T.SAND)) return false; }
    return B.afloat ? wet === n * n : B.shore ? wet > 2 && wet < n * n - 1 : !wet;
  }
  /** Rock faces, arches and waterfalls look at the one who builds the land; the others lie as they fall. */
  const facing = (x, y) => (way >= 0 ? way : ['n.wall', 'n.arch', 'n.falls', 'n.needle'].includes(type) ? 1 : Math.abs(Math.round(Math.sin(x * 12.9898 + y * 78.233 + luck) * 43758)) % TURNS), extra = (x, y) => (isNature(type) ? { a: facing(x, y), s: SIZES[big] } : {});
  const show = () => { ed.S().props = list.filter((e) => isProp(e.t)); ed.view()?.scenery.redo(); };
  function stand(e) { const S = ed.S(); if (isProp(e.t)) { show(); return; } if (e.t === 'relic') { S.relics.push({ id: S.relics.length + 1, x: e.x, y: e.y, by: 0, in: 0 }); return; } if (size(e.t)) { for (const [x, y] of tiles(e)) S.nodeK[y * S.N + x] = 0; e.id = addBuilding(S, e.p, e.t, e.x, e.y, true).id; } else { const u = addUnit(S, UNITS[e.t].cls === 'beast' && e.t !== 'sheep' ? -1 : e.p, e.t, e.x, e.y), a = ((e.x * 7.3 + e.y * 3.1) % 6.28); u.dx = Math.sin(a); u.dy = Math.cos(a); e.id = u.id; } }
  function away(e) { const S = ed.S(); if (isProp(e.t)) { S.props = (S.props || []).filter((o) => o !== e); ed.view()?.scenery.redo(); return; } if (e.t === 'relic') { S.relics = S.relics.filter((r) => r.x !== e.x || r.y !== e.y); return; } S.ents = S.ents.filter((o) => o.id !== e.id); S.byId.delete(e.id); if (size(e.t)) for (const [x, y] of tiles(e)) { S.at[y * S.N + x] = 0; S.solid[y * S.N + x] = 0; } }
  const add = (e) => { if (list.length > 1100 || !fits(e.t, e.x, e.y, e)) return false; list.push(e); stand(e); if (size(e.t)) ed.touch(e.x, e.y, e.x + size(e.t) - 1, e.y + size(e.t) - 1); return true; };
  /** Sets one down at this point, and its counterparts for the other sides. */
  function put(x, y) {
    const S = ed.S(), n = size(type), N = S.N, m = ed.copies(); let some = false; if (n) { x = Math.round(x - n / 2); y = Math.round(y - n / 2); } else if (type === 'relic') { x = Math.floor(x) + 0.5; y = Math.floor(y) + 0.5; } else { x = Math.round(x * 10) / 10; y = Math.round(y * 10) / 10; }
    /* over a river the track gets its bridge by itself */ const kind = (u, v) => (type === 'rail' && u >= 0 && v >= 0 && u < N && v < N && [T.RIVER, T.REEDS].includes(S.terrain[v * N + u]) ? 'railbridge' : type);
    for (let i = 0; i < m; i++) { const [u, v] = i === 0 ? [x, y] : i === 1 ? [N - x - n, N - y - n] : i === 2 ? [N - y - n, x] : [y, N - x - n], p = isProp(type) || owner < 0 ? -1 : m === 1 ? owner : owner - (owner % m) + (owner + i) % m; if (p < Math.max(2, S.starts.length) && add({ t: kind(u, v), p, x: u, y: v, ...(isNature(type) ? { ...extra(x, y), ...(i && m > 1 ? { a: (facing(x, y) + [0, 8, 4, 12][i]) % TURNS } : {}) } : {}) })) some = true; } return some;
  }
  return {
    get list() { return list; }, get line() { return !size(type) || !!LINE[type]; }, get reach() { return size(type) ? size(type) / 2 : isNature(type) ? (STONES[type.slice(2)]?.room || 0.5) * SIZES[big] / 10 : 0.45; }, get tint() { return owner < 0 || isProp(type) ? null : TEAM[owner % 16]; }, /** What would be set down here, to be shown under the pointer. */ ghost(x, y) { return open && isNature(type) ? { t: type, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, ...extra(Math.round(x * 10) / 10, Math.round(y * 10) / 10) } : null; }, get step() { return size(type) || (isNature(type) ? (STONES[type.slice(2)]?.room || 0.7) * SIZES[big] / 10 * 1.7 : 0) || (type === 'relic' ? 3 : isProp(type) ? 1.6 : 0.9); }, put,
    /** Everything new: after opening a land, or after taking a stroke back. */
    set(L) { const S = ed.S(); S.ents = []; S.byId.clear(); S.at.fill(0); S.solid.fill(0); S.relics = []; S.props = []; list = []; for (const e of L || []) if ((e.t === 'relic' || isProp(e.t) || Object.hasOwn(UNITS, e.t) || Object.hasOwn(BUILDINGS, e.t)) && e.p < MOST && (size(e.t) ? e.p >= 0 : true)) { const o = { t: e.t, p: e.p, x: size(e.t) ? Math.floor(e.x) : e.x, y: size(e.t) ? Math.floor(e.y) : e.y, ...(isNature(e.t) ? { a: e.a || 0, s: e.s || 10 } : {}) }; if (fits(o.t, o.x, o.y)) { list.push(o); stand(o); } } },
    copy: () => list.map(({ t, p, x, y, a, s }) => ({ t, p, x, y, ...(isNature(t) ? { a, s } : {}) })),
    /** Takes away what lies under the brush; true when something went. */
    clear(x, y, r) { const gone = list.filter((e) => { const n = size(e.t) / 2; return Math.hypot(e.x + n - x, e.y + n - y) < r + (isNature(e.t) ? (STONES[e.t.slice(2)]?.room || 0.3) * (e.s || 10) / 10 * 0.7 : n * 0.8); }); gone.forEach(away); if (gone.length) list = list.filter((e) => !gone.includes(e)); return gone.length > 0; },
    /** After the ground has changed: what can no longer stand there goes, buildings settle anew. */
    settle(x0, y0, x1, y1) { const near = list.filter((e) => { const n = size(e.t) || 1; return e.x + n >= x0 - 1 && e.y + n >= y0 - 1 && e.x <= x1 + 1 && e.y <= y1 + 1; }); for (const e of near) { away(e); list = list.filter((o) => o !== e); if (fits(e.t, e.x, e.y, e)) { list.push(e); stand(e); } } },
    // ── what the bar of the editor shows of it. say(): something was chosen, draw the bar anew. ──
    set open(on) { open = on; }, get kind() { return GROUPS[group][0]; }, get type() { return type; }, get name() { return nameOf(type); }, get owner() { return owner; }, get mark() { return [group, type, owner, way, big].join(); }, /** Rocks and plants have a size, rocks a direction too. */ get turns() { return !!STONES[type.slice(2)] && isNature(type); }, get grows() { return isNature(type); }, /** Do these belong to a player? */ get owned() { return !['Rocks', 'Plants', 'Scenery'].includes(GROUPS[group][0]) && (GROUPS[group][0] !== 'Wild' || type === 'sheep'); },
    pick(name, t = null) { group = GROUPS.findIndex(([n]) => n === name); if (t && GROUPS[group][1].includes(t)) type = t; else if (!GROUPS[group][1].includes(type)) type = GROUPS[group][1][0]; },
    owners(say) { const many = Math.max(2, ed.S().starts.length); if (owner >= many) owner = 0; return Array.from({ length: many }, (_, i) => press(el('button.lord' + (i === owner ? '.on' : ''), { 'aria-label': 'Player ' + (i + 1), title: 'Player ' + (i + 1), style: { background: '#' + TEAM[i % 16].getHexString() } }, String(i + 1)), () => { owner = i; ed.ui('tap'); say(); })); },
    thumbs(say) { const G = GROUPS[group], plain = ['Scenery', 'Rocks', 'Plants'].includes(G[0]), wild = plain || G[0] === 'Wild', S = ed.S(); return G[1].map((t) => { const im = el('img', { alt: '', draggable: false }), c = wild && t !== 'sheep' ? null : TEAM[owner % 16]; if (t === 'relic') im.style.display = 'none'; else (isNature(t) ? ed.pictures?.nature(t.slice(2)) : plain ? ed.pictures?.thing(t, sceneryAge(t.slice(2))) : UNITS[t] ? ed.pictures?.unit(t, c, wild ? t : lookOf(t, 0, UNITS[t].charter || 1)) : ed.pictures?.house(t, S.players[owner]?.realm || 'aldermark', owner % 16, Math.max(S.players[owner]?.charter || 1, BUILDINGS[t].charter || 1)))?.then((u) => { if (u) im.src = u; }); return press(el('button.thing' + (t === type ? '.on' : ''), { title: nameOf(t), 'aria-label': nameOf(t) }, im, t === 'relic' ? icon('relic') : null, el('small', nameOf(t))), () => { type = t; ed.ui('tap'); say(); }); }); },
    /** Which way a rock looks. */ turning(say) { const go = (n) => { way = (Math.max(0, way < 0 ? facing(0, 0) : way) + n + TURNS) % TURNS; ed.ui('tap'); say(); }; return [press(el('button.btn', { title: 'Turn left', 'aria-label': 'Turn left' }, icon('undo')), () => go(1)), press(el('button.btn.fall' + (way < 0 ? '.on' : ''), { title: 'As it falls', 'aria-label': 'As it falls' }, icon('dice')), () => { way = -1; ed.ui('tap'); say(); }), press(el('button.btn', { title: 'Turn right', 'aria-label': 'Turn right' }, icon('redo')), () => go(-1))]; },
    /** How big rocks and plants are, in tenths. */ get big() { return big; }, set big(v) { big = Math.min(SIZES.length - 1, Math.max(0, v | 0)); }, bigs: SIZES,
  };
}
void K;
