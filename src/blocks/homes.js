// Houses. No two neighbours need to look alike: o.v is a number the game takes from the place of the house, and everything that varies comes out of it,
// so that all players see the same street. What stays the same is what a player has to recognise: two by two tiles, the walls and roofs of the people, and
// that every age packs more people onto the same ground.
import { tones, body, cloth, logs, barrel, crate, bush, fence, man, cart, tree } from './parts.js';
const { PI, cos, sin, floor } = Math;

/** Throws that always fall the same way for the same house. */
export function dice(v) { let i = 0; const f = (n = 1) => { i++; const q = sin((v + 1) * 127.1 + i * 311.7) * 43758.5453; return (q - floor(q)) * n; }; f.of = (list) => list[floor(f(list.length))]; f.from = (a, b) => a + f(b - a); f.yes = (p = 0.5) => f() < p; return f; }

/** Things in the yard: places = where there is room, as [x, z]. */
function yard(k, o, d, places) {
  const things = { eu: ['barrel', 'crate', 'bush', 'logs', 'hay', 'cart', 'wash'], am: ['pot', 'pots', 'bush', 'maize', 'crate', 'wash'], as: ['barrel', 'pot', 'bush', 'crate', 'logs', 'wash'], me: ['pot', 'pots', 'barrel', 'crate', 'wash'] }[o.r], used = [];
  for (const [x, z] of places) { const w = d.of(things.filter((t) => !used.includes(t))); used.push(w); const s = d.from(0.85, 1.15);
    if (w === 'barrel') { barrel(k, x, z, 0.16 * s); if (d.yes()) barrel(k, x + 0.17, z + 0.06, 0.13); } else if (w === 'crate') { crate(k, x, z, 0.17 * s); if (d.yes()) crate(k, x + 0.02, z, 0.13, undefined, 0.17 * s); } else if (w === 'bush') { bush(k, x, z, 0.16 * s); if (d.yes()) bush(k, x + 0.14, z - 0.1, 0.11); }
    else if (w === 'logs') logs(k, x, z, 3, 0.34, 0.05, d.of([0, PI / 2])); else if (w === 'hay') k.lump('#d9bd66', x, 0, z, 0.19 * s, 0.24, x * 9, 7); else if (w === 'cart') cart(k, x, z, d(6), '#8d8168'); else if (w === 'maize') for (let i = 0; i < 4; i++) k.cone('#6f9a3e', x + (i % 2) * 0.11 - 0.05, 0, z + floor(i / 2) * 0.12 - 0.06, 0.045, 0.34, 5); else if (w === 'palm') tree(k, x, z, 0.75 * s, 'palm');
    else if (w === 'pot' || w === 'pots') for (let i = 0; i < (w === 'pot' ? 1 : 3); i++) k.lathe(i % 2 ? '#a5673f' : '#b5683f', x + [0, 0.17, 0.05][i], 0, z + [0, 0.04, 0.16][i], [[0.05, 0], [0.12, 0.1], [0.06, 0.22], [0.07, 0.26]].map(([a, b]) => [a * s, b * s]), 9);
    else { const q = [[-0.17, 0.1], [0.17, -0.1]]; for (const [a, b] of q) k.beam('#6b4a2c', [x + a, 0, z + b], [x + a, 0.36, z + b], 0.014); k.beam('#ddd6c6', [x + q[0][0], 0.34, z + q[0][1]], [x + q[1][0], 0.34, z + q[1][1]], 0.006); for (let i = 0; i < 3; i++) k.at(x + (i - 1) * 0.1, 0.16, z - (i - 1) * 0.06, () => k.box(['#e9e2d0', '#a9b4ba', '#d8c9a4'][(i + used.length) % 3], 0, 0, 0, 0.08, 0.18, 0.01), { turn: 0.53 }); } }
}

/** The first age: one hut, or a big one and a small one, or two. */
function hut(k, o, x, z, s, turn = 0) {
  const C = tones(o); k.at(x, 0, z, () => {
    if (o.r === 'eu') body(k, o, 0, 0, 1.4, 0.45, 1.0, { rise: 0.75, nx: 1, nz: 1, wins: false });
    else if (o.r === 'am') { k.cyl(C.wall, 0, 0, 0, 0.62, 0.5, 0.6, 12); k.cone(C.roof, 0, 0.46, 0, 0.82, 0.85, 12); k.door(C.door, 0, 0, 0.6, 0.26, 0.4); }
    else if (o.r === 'as') { k.cyl('#c9b78f', 0, 0, 0, 0.72, 0.45, 0.7, 14); k.lathe('#d8caa4', 0, 0.45, 0, [[0.76, 0], [0.5, 0.26], [0.12, 0.4], [0.12, 0.46], [0, 0.46]], 14); k.box('#8a4a2f', 0, 0, 0.68, 0.28, 0.42, 0.06); k.lathe('team', 0, 0.24, 0, [[0.732, 0], [0.732, 0.15]], 14); k.lathe('edge', 0, 0.21, 0, [[0.73, 0], [0.73, 0.03]], 14); }
    else { k.lathe(C.wall, 0, 0, 0, [[0.66, 0], [0.64, 0.4], [0.5, 0.78], [0.24, 1.05], [0.05, 1.14]], 14); k.door(C.door, 0, 0, 0.6, 0.3, 0.45, 'f', 'round', 0.08); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2 + 0.3; k.beam(C.trim, [cos(a) * 0.5, 0.7, sin(a) * 0.5], [cos(a) * 0.68, 0.72, sin(a) * 0.68], 0.022); } k.lathe('team', 0, 0.28, 0, [[0.668, 0], [0.63, 0.17]], 14); }
  }, { size: s, turn });
}
function dark(k, o, d, plan) {
  if (plan === 0) { hut(k, o, -0.06, -0.1, 1, d.from(-0.12, 0.12)); yard(k, o, d, [[0.78, 0.7]]); }
  else if (plan === 1) { hut(k, o, -0.26, -0.3, 0.86); hut(k, o, 0.52, 0.42, 0.52, 0.5); yard(k, o, d, [[-0.6, 0.72]]); }
  else if (plan === 2) { hut(k, o, 0.3, -0.36, 0.72, 0.1); hut(k, o, -0.42, 0.34, 0.66, 0.35); yard(k, o, d, [[0.6, 0.6]]); }
  else { hut(k, o, 0.1, -0.18, 0.92, 0.2); fence(k, [[-0.9, -0.2], [-0.9, 0.9], [0.1, 0.9]], '#7a5a38', 0.2); yard(k, o, d, [[-0.62, 0.62], [0.72, 0.74]]); }
}

/** Ages 2 to 4. A plan says where the bodies stand; the dice say how high, which way the roof runs and what leans against it. */
function town(k, o, d, plan) {
  const C = tones(o), n = o.a - 2, flat = o.r === 'me', H = [0.62, 0.92, 1.22][n] + d.from(0, 0.16), ny = n > 0 ? 2 : 1, up = (x) => (flat ? 0 : x), doors = { high: [0.4, 0.3, 0.3][n], wide: [0.24, 0.2, 0.18][n], comb: false }, dome = flat && d.yes(0.6) ? 0.24 + n * 0.03 : 0;
  const stack = (x, z, h) => { if (o.r === 'eu') k.box(C.base, x, 0, z, 0.22, h, 0.22), k.box(C.trim, x, h, z, 0.26, 0.05, 0.26), d.yes(0.6) && k.fume(x, h + 0.08, z, 0.55); }, high = H + 0.1, annex = (x, z, w, h, dd, side) => { if (flat) { body(k, o, x, z, w, h, dd, { rise: 0, nx: 1, nz: 1, ny: 1, door: null, ...doors }); return; } k.box(C.wall, x, 0, z, w, h, dd); k.at(x, h, z, () => k.shed(C.roof, 0, 0, 0, side === 'r' ? dd : w, 0.26, side === 'r' ? w : dd, 0.06), { turn: side === 'r' ? PI / 2 : 0 }); k.door(C.door, side === 'r' ? x + w / 2 : x, 0, side === 'r' ? z : z + dd / 2, 0.2, h * 0.7, side); };
  const dormer = (x, y, z) => { if (o.r !== 'eu' || !n) return; k.box(C.wall, x, y, z, 0.24, 0.24, 0.26); k.door(C.win, x, y + 0.06, z + 0.13, 0.12, 0.14); k.gable(C.roof, x, y + 0.24, z, 0.24, 0.13, 0.3, { ridge: 'z', over: 0.03, end: C.wall }); };
  const roofroom = (x, y, z) => { if (!flat || y < 0.3) return; k.box(C.wall, x, y, z, 0.46, 0.36, 0.46); k.box(C.door, x, y, z + 0.23, 0.14, 0.26, 0.02); if (d.yes()) k.shed('team', x, y + 0.2, z + 0.36, 0.44, 0.1, 0.3, 0.01); };
  if (n === 2) { // the fourth age: narrow and tall, wall to wall; two of them, or three, or two and a yard behind a gate
    const m = plan % 3 === 1 ? 3 : 2, W = [0.86, o.r === 'as' ? 0.54 : 0.58][m - 2]; for (let i = 0; i < m; i++) { const x = (i - (m - 1) / 2) * (W + 0.03), h = 1.0 + d(0.62), z = d.from(-0.14, 0.02), D = d.from(1.2, 1.45) - (plan === 2 ? 0.25 : 0), ridge = m === 3 || d.yes(0.65) ? 'z' : 'x'; body(k, o, x, z - (plan === 2 ? 0.16 : 0), W, h, D, { rise: up(d.from(0.46, 0.62)), ridge, nx: m === 3 ? 1 : 2, ny: h > 1.25 ? 3 : 2, nz: 3, ...doors, dome: i === 0 ? dome : 0 }); if (o.r === 'eu') { k.box(C.base, x + W * 0.24, h - 0.1, -0.44, 0.19, 0.62, 0.19); if (ridge === 'x') dormer(x, h + 0.08, z + D * 0.27 - (plan === 2 ? 0.16 : 0)); } if (i === m - 1) roofroom(x, h, -0.34); }
    if (plan === 2) { k.box(C.base, -0.55, 0, 0.78, 0.7, 0.3, 0.09); k.box(C.base, 0.6, 0, 0.78, 0.6, 0.3, 0.09); yard(k, o, d, [[-0.66, 0.6], [0.6, 0.6]]); } else yard(k, o, d, [[-0.8, 0.84], [0.76, 0.84]]); cloth(k, 0, 0.5, 0.66 - (plan === 2 ? 0.22 : 0), 0.17, 0.36); return;
  }
  if (plan === 0) { body(k, o, -0.05, -0.06, 1.5, H, 1.08, { rise: up(0.66), nx: 2, ny, nz: 1, dome, ...doors }); stack(d.of([-0.55, 0.5]), -0.36, high + 0.62); dormer(d.of([-0.4, 0.35]), H + 0.1, 0.28); roofroom(0.4, H, -0.2); yard(k, o, d, [[-0.78, 0.76], [0.72, 0.76]]); }
  else if (plan === 1) { body(k, o, -0.24, -0.02, 1.04, H, 1.5, { rise: up(0.62), ridge: 'z', nx: 2, ny, nz: 2, dome, ...doors }); annex(0.55, -0.2, 0.52, H * 0.62, 0.95, 'r'); stack(-0.5, -0.5, high + 0.46); yard(k, o, d, [[0.66, 0.62]]); }
  else if (plan === 2) { body(k, o, -0.12, -0.36, 1.42, H, 0.9, { rise: up(0.56), ridge: 'x', nx: 2, ny, nz: 1, ...doors, door: null }); body(k, o, -0.42, 0.28, 0.72, H * 0.86, 0.86, { rise: up(0.42), ridge: 'z', nx: 1, ny: 1, nz: 1, ...doors }); stack(0.4, -0.5, high + 0.5); dormer(0.3, H + 0.06, -0.12); roofroom(0.2, H, -0.36); yard(k, o, d, [[0.4, 0.48], [0.76, 0.2]]); }
  else if (plan === 3) { const h = H * 0.62; body(k, o, 0.36, -0.12, 0.86, H * 1.18, 1.0, { rise: up(0.52), ridge: 'z', nx: 1, ny, nz: 2, dome, ...doors }); body(k, o, -0.46, -0.16, 0.78, h, 0.92, { rise: up(0.4), ridge: 'x', nx: 1, nz: 1, ny: 1, ...doors, door: null }); stack(-0.62, -0.3, h + 0.62); yard(k, o, d, [[-0.6, 0.62], [-0.2, 0.74]]); }
  else { body(k, o, 0, -0.14, 1.02, H * 1.05, 1.12, { rise: up(0.6), ridge: d.of(['x', 'z']), nx: 2, ny, nz: 2, ...doors }); annex(0.72, -0.16, 0.36, H * 0.55, 0.9, 'r'); if (d.yes()) k.shed(o.r === 'me' ? 'team' : C.roof, 0, H * 0.52, 0.56, 0.9, 0.12, 0.34, 0.02), [-0.4, 0.4].forEach((x) => k.box(C.trim, x, 0, 0.68, 0.045, H * 0.54, 0.045)); stack(-0.4, -0.52, high + 0.6); yard(k, o, d, [[-0.76, 0.5]]); }
  if (flat && plan < 3) k.stairs(C.base, 0.86, 0, 0.1, 0.18, H * 0.6, 0.6, 5); cloth(k, plan === 2 ? -0.42 : plan === 3 ? 0.36 : -0.24, H * 0.55, plan === 2 ? 0.73 : plan === 1 ? 0.75 : plan === 0 ? 0.5 : 0.42, 0.18, 0.28);
}

/** The Steam Age: a row under one roof. Every front has its own owner, one of them built higher or opened a shop. */
function terrace(k, o, d, plan) {
  const C = tones(o), W = 0.62, H = 1.65, r = o.r, tall = plan === 1 ? d.of([0, 2]) : -1, shop = plan === 2 ? d.of([0, 2]) : -1, low = plan === 3, h0 = low ? 1.2 : H, floors = low ? [0.22, 0.78] : [0.22, 0.78, 1.3], paint = r === 'am' ? ['#e3c9b0/w', '#ece7d9/w', '#b9cbbf/w', '#d9d0b0/w', '#c9c2cf/w'] : r === 'eu' && !o.p ? [C.wall, '#a95a40/b', '#bda27c/b', C.wall] : r === 'eu' ? [C.wall, '#a5604a/b', '#8a4636/b'] : r === 'as' ? [C.wall, '#a26a58/b', '#86604f/b'] : [C.wall, '#e2c596/s', '#efdcb4/s'], first = floor(d(5));
  for (let i = 0; i < 3; i++) { const x = (i - 1) * W, f = 0.53, hh = i === tall ? H + 0.5 : h0, flip = d.of([-1, 1]), rows = i === tall ? [...floors, 1.82] : floors; k.box(C.base, x, 0, -0.05, W, 0.1, 1.2); k.box(paint[(first + i) % paint.length], x, 0.1, -0.05, W - 0.015, hh, 1.15); if (r === 'me') for (let j = 1; j < hh / 0.16 - 0.5; j += 2) k.box(C.trim, x, 0.1 + j * 0.16, -0.05, W, 0.06, 1.165);
    const pane = (X, y, w, h) => { k.door(C.trim, X, y - 0.03, f, w + 0.07, h + 0.08, 'f', 'round', 0.02); k.door(C.win, X, y, f, w, h, 'f', 'round', 0.03); }; for (const y of rows) if (y > 0.5) { pane(x + 0.14, y, 0.13, 0.28); pane(x - 0.14, y, 0.13, 0.28); }
    if (i === shop) { k.box(C.win, x, 0.16, f, W - 0.14, 0.32, 0.05); for (let j = 0; j < 5; j++) k.shed(j % 2 ? '#f1e8d3' : 'team', x + (j - 2) * 0.112, 0.52, f + 0.14, 0.11, 0.12, 0.26, 0.002); k.box(C.trim, x, 0.64, f, W - 0.06, 0.08, 0.05); crate(k, x + 0.14, f + 0.34, 0.13); } else { pane(x + 0.13 * flip, 0.22, 0.13, 0.28); k.door(C.trim, x - 0.14 * flip, 0.1, f, 0.23, 0.44, 'f', 'round', 0.02); k.door('team', x - 0.14 * flip, 0.1, f, 0.17, 0.4, 'f', 'round', 0.03); k.stairs(C.base, x - 0.14 * flip, 0, f, 0.2, 0.1, 0.14, 2); if (d.yes(0.35) && r !== 'me') { k.cut(C.trim, x + 0.13 * flip, 0.14, f + 0.03, 0.27, 0.2, 0.06, [[0, 0], [0.42, 0]]); k.cut(C.win, x + 0.13 * flip, 0.2, f + 0.035, 0.27, 0.21, 0.06, [[0, 0], [0.26, 0]]); k.cut('team', x + 0.13 * flip, 0.56, f + 0.03, 0.3, 0.23, 0.06, [[0, 0], [0.05, 0.05]]); } } }
  k.windows(C.win, 0, 0.2, -0.05, 1.86, h0 - 0.05, 1.15, 0, floors.length, 2, { gw: 0.13, gh: 0.28, frame: C.trim }); const top = h0 + 0.1, parts = tall < 0 ? [[0, 1.86, top]] : [[(tall ? -1 : 1) * W / 2, W * 2, top], [(tall - 1) * W, W, H + 0.6]];
  for (const [x, w, y] of parts) { k.box(C.trim, x, y, -0.05, w + 0.08, 0.06, 1.24); const Y = y + 0.06; if (r === 'as') k.swing(C.roof, x, Y + 0.02, -0.05, w, 0.5, 1.15, w * 0.62, { over: 0.14 }); else if (r === 'me') { k.box('#d9c69c', x, Y, -0.05, w, 0.012, 1.14); k.rim(C.wall, x, Y, -0.05, w + 0.06, 1.2, 0.14, 0.06); k.coping(x, Y + 0.14, -0.05, w + 0.04, 1.18, 0.07, 0.13); if (w > 1 || tall >= 0) k.dome(C.dome, x + (w > 1 ? d.of([-0.45, 0.45]) : 0), Y, -0.2, w > 1 ? 0.3 : 0.24); } else if (r === 'am') { k.box('#ffffff', x, Y, 0.52, w + 0.04, 0.24, 0.07); k.hip(C.roof, x, Y, -0.1, w, 0.35, 1.05, w * 0.55, 0.04); } else { k.gable(C.roof, x, Y, -0.05, w, 0.5, 1.15, { end: C.wall, over: 0.04, ridge: w > 1 ? 'x' : d.of(['x', 'z']) }); if (w > 1) for (const u of d.yes(0.6) ? [-w / 4, w / 4] : [0]) { k.box(C.trim, x + u, Y + 0.1, 0.24, 0.24, 0.24, 0.24); k.door(C.win, x + u, Y + 0.15, 0.36, 0.13, 0.15); k.gable(C.roof, x + u, Y + 0.34, 0.2, 0.24, 0.13, 0.34, { ridge: 'z', over: 0.03, end: C.trim }); } } }
  if (r === 'am') { k.shed(C.roof, 0, 0.62, 0.72, 1.86, 0.1, 0.32, 0.02); for (const x of [-0.92, -0.31, 0.31, 0.92]) k.box('#ffffff', x, 0.05, 0.85, 0.04, 0.55, 0.04); }
  if (r !== 'me') for (const x of d.of([[-0.86, 0.31], [-0.31, 0.86], [-0.31, 0.31]])) { const y = tall >= 0 && Math.abs(x - (tall - 1) * W) < 0.4 ? H + 0.62 : top; k.box(C.wall, x, y, -0.3, 0.22, 0.66, 0.3); for (const z of [-0.38, -0.22]) k.cyl('#c98a5e', x, y + 0.66, z, 0.045, 0.12, 0.04, 7); }
  if (d.yes()) bush(k, d.of([-0.62, 0.62]), 0.86, 0.1); if (d.yes(0.6)) man(k, d.from(-0.4, 0.4), 0.86, '#6b5a4a', 1);
}

/** o.v = which house. */
export function cottage(k, o) { const v = o.v || 0, d = dice(v), plan = v % (o.a < 2 ? 4 : o.a < 4 ? 5 : o.a < 5 ? 3 : 4); (o.a < 2 ? dark : o.a < 5 ? town : terrace)(k, o, d, plan); }
