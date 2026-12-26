// What the block models share: the colours of every region, age and political line, walls with a roof in the manner of the place, and things to put beside them.
// o = { a: age 1–8, r: region eu am as me, l: line fm ws co }. A body stands with its middle on x, z.
import { walls, shell } from './regimes.js';
const DARK = '#2b211a', GLASS = '#8fb9c6/g';
export const HOME = {
  eu: [null,
    { wall: '#8f7550/w', trim: '#4f3a24/w', roof: '#ab8f50/r', base: '#8d8472/s', door: DARK, win: DARK, frame: true },
    { wall: '#dcc89c', trim: '#5a3c24/w', roof: '#b99d56/r', base: '#a39c8c/s', door: '#4a3220/w', win: DARK, frame: true },
    { wall: '#cfc7b4/s', trim: '#e8dfca', roof: '#66758c/r', base: '#a29b8c/s', door: '#4a3220/w', win: '#3b4650' },
    { wall: '#c9c1af/s', trim: '#f0e8d4', roof: '#4c5c78/r', base: '#99927f/s', door: '#5a2f1f/w', win: '#40566b/g' },
    { wall: '#d3c39c/b', trim: '#f3ecdc', roof: '#4a5870/r', base: '#b8af9b/s', door: '#23402f', win: GLASS }],
  // Germanic Europe, from the third age on: timber frames, then brick with stepped gables
  de: [null, null, null,
    { wall: '#eadcb8', trim: '#4a2f1d/w', roof: '#a94e2c/r', base: '#8f8778/s', door: '#4a3220/w', win: '#3b4650', frame: true },
    { wall: '#bd7a5a/b', trim: '#ecdfc2', roof: '#8a3f2a/r', base: '#8a7f6e/s', door: '#3d2a1c/w', win: '#40566b/g', step: true },
    { wall: '#ab644a/b', trim: '#e9dcc0', roof: '#5f4a44/r', base: '#a79d8a/s', door: '#2c4a38', win: GLASS, step: true }],
  am: [null,
    { wall: '#b3935f/w', trim: '#6d4c2a/w', roof: '#c7a75c/r', base: '#b9ab8a/s', door: DARK, win: DARK },
    { wall: '#dccda4', trim: '#a63a26', roof: '#c2a054/r', base: '#cdc1a2/s', door: DARK, win: DARK },
    { wall: '#e4d9bc/s', trim: '#b63c27', roof: '#bb984c/r', base: '#cfc4a7/s', door: DARK, win: DARK },
    { wall: '#c4543b', trim: '#f1e5c6', roof: '#2f9d92', base: '#dbd0b3/s', door: DARK, win: '#1f5f59' },
    { wall: '#ece7d9/w', trim: '#ffffff', roof: '#5b7a6b/r', base: '#b57f5e/b', door: '#7c2d22', win: GLASS }],
  as: [null,
    { wall: '#a98d60/w', trim: '#5d4326/w', roof: '#9d8349/r', base: '#8f8773/s', door: DARK, win: DARK },
    { wall: '#e8dfc8', trim: '#6b3a22/w', roof: '#77715a/r', base: '#aaa493/s', door: '#5a321f/w', win: '#efe3c0' },
    { wall: '#ece4d2', trim: '#a23526', roof: '#43585f/r', base: '#a8a294/s', door: '#6d2318', win: '#f1e2b8' },
    { wall: '#b63a28', trim: '#e6b94c', roof: '#d39d30/r', base: '#d9d2c1/s', door: '#5b1c14', win: '#f3d98c' },
    { wall: '#93594a/b', trim: '#ece2cc', roof: '#3d6d59/r', base: '#b4aa96/s', door: '#7d2519', win: GLASS }],
  me: [null,
    { wall: '#c59d66', trim: '#6b4c2b/w', roof: '#ad8f50/r', base: '#b58f5c', door: DARK, win: DARK },
    { wall: '#d0a870', trim: '#5f4228/w', roof: '#c39a62', base: '#b98f5a', door: '#4b321e/w', win: DARK, dome: '#d9b47c' },
    { wall: '#e0c08a/s', trim: '#7a5030/w', roof: '#d2b07a', base: '#c5a470/s', door: '#4b321e/w', win: '#3a2a1c', dome: '#efe3c6' },
    { wall: '#efdfbd/s', trim: '#2b7f8c', roof: '#dcc79d', base: '#d0b684/s', door: '#1f5a66', win: '#1f4f5a', dome: '#2a93a0' },
    { wall: '#ead5a8/s', trim: '#a85a3e', roof: '#d6c096', base: '#c9b080/s', door: '#5b2f1c', win: GLASS, dome: '#3f8f7e' }],
};
/** What everybody builds alike, age by age. */
const ALL = [null, HOME.eu[1], null, null, null,
  { wall: '#96523d/b', trim: '#dccfb3', roof: '#4c5058/r', base: '#a99f8b/s', door: '#33453c', win: GLASS, iron: '#3d444a', mark: '#c79a3a' },
  { wall: '#7f5e4c/b', trim: '#b9b2a2', roof: '#686e6f', base: '#a59e8f', door: '#3c4a52', win: '#93b6bd/g', iron: '#535d62', mark: 'team' },
  { wall: '#e3e6e5', trim: '#b9c0c2', roof: '#aeb6b8', base: '#c3c6c4', door: '#4a5a66', win: '#4f93b8/g', iron: '#8b969c', mark: 'team' },
  { wall: '#aab4ba', trim: '#525c65', roof: '#7f8b94', base: '#5e6871', door: '#2c333a', win: '#53dcff/*', iron: '#6b7680', mark: 'team' }];
/** The lines, in the Industrial, the Modern and the Space Age. */
export const LINE = {
  fm: { 6: { wall: '#ead9b4', trim: '#cf9f38', roof: '#8c7a5a', win: '#7fa6b0/g', mark: 'team', dark: '#4a3d30' }, 7: { wall: '#f1efe9', trim: '#ffffff', roof: '#c9ced0', win: '#5aa7cf/g', mark: 'team', dark: '#39424a', gold: '#c9a063' }, 8: { wall: '#3a3b3f', trim: '#806548', roof: '#2b2c30', win: '#2c3a42/g', mark: 'team', dark: '#1b1c1f', gold: '#c39a63', glass: '#1f2930/g', stone: '#c6bfb0/s', lit: '#ffe4b8/*' } },
  ws: { 6: { wall: '#ab5a42/b', trim: '#f0eadb', roof: '#5f8f5c/r', win: '#a9cfd4/g', mark: 'team', dark: '#4b3a30' }, 7: { wall: '#eef0ea', trim: '#c99d68/w', roof: '#6da04a', win: '#8ecbd6/g', mark: 'team', dark: '#4d5a52' }, 8: { wall: '#fbfcf8', trim: '#dfe8da', roof: '#7dbb5a', win: '#a5d8e2/g', mark: 'team', dark: '#6f8a78', glass: '#a5d8e2/g' } },
  co: { 6: { wall: '#bca781/s', trim: '#d8c9a6', roof: '#7a6e5c', win: '#5b6a6e/g', mark: 'team', dark: '#4e463c' }, 7: { wall: '#a29d92', trim: '#c2bdb1', roof: '#87837a', win: '#4f5c63/g', mark: 'team', dark: '#45433f' }, 8: { wall: '#8b867c', trim: '#5b5852', roof: '#4a4844', win: '#ffab45/*', mark: 'team', dark: '#2c2b29', gold: '#c99a3a', plate: '#666b64', lit: '#ffab45/*', troop: '#5d5f55' } },
};
/** What a line adds to its colours when it builds barracks, mills and towers. */
const MORE = {
  fm: { 6: { trim: '#f3e6c6', base: '#a89f8c', door: '#4a2a1f', iron: '#4a4f52', gold: '#cf9f38' }, 7: { base: '#cfccc4', door: '#39424a', iron: '#8b969c' }, 8: { base: '#a8a194', door: '#121316', iron: '#5b5c60' } },
  ws: { 6: { base: '#b8ae98', door: '#2f5a45', iron: '#566058', gold: '#d9b24a' }, 7: { base: '#c9cbbf', door: '#3c6b4a', iron: '#7d8a80', gold: '#e3c14a' }, 8: { base: '#dfe8da', door: '#5b8268', iron: '#b9c9bd', gold: '#d9b27c' } },
  co: { 6: { base: '#8f8670/s', door: '#5a2a20', iron: '#4e463c', gold: '#d9a82f' }, 7: { base: '#8a867c', door: '#3c3a36', iron: '#5a5853', gold: '#d9a82f' }, 8: { base: '#2c2b29', door: '#141313', iron: '#4a4a47' } },
};
const home = (o) => (o.r === 'eu' && o.p && o.a > 2 ? HOME.de : HOME[o.r])[o.a];
export const tones = (o, own = true) => (o.a < 5 || (own && o.a < 6) ? home(o) : shared(o)), shared = (o) => (o.s && o.a > 5 ? { ...ALL[o.a], ...LINE[o.s][o.a], ...MORE[o.s][o.a], s: o.s, a: o.a, key: o.key } : ALL[o.a] || home(o)), line = (o) => LINE[o.l][o.a];
const { PI, cos, sin, max, min, abs } = Math;

/** A roof in the manner of the place. */
export function roof(k, o, x, y, z, w, h, d, { ridge = w >= d ? 'x' : 'z', end = null, C = tones(o), dome = 0, comb = o.a === 4 } = {}) {
  const r = o.a > 4 && o.a !== 5 ? 'eu' : o.r;
  if (r === 'eu') { const L = (ridge === 'x' ? w : d) / 2 + 0.11, q = C.step ? 0.26 : 0; k.gable(C.roof, x, y, z, w - (ridge === 'x' ? q : 0), h, d - (ridge === 'x' ? 0 : q), { ridge, end: end || C.wall, over: 0.11 }); k.box(o.a > 2 && o.a < 6 ? '#827c72/s' : C.trim, x, y + h - 0.02, z, ridge === 'x' ? L * 2 - q : 0.07, 0.05, ridge === 'x' ? 0.07 : L * 2 - q); if (C.step) for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const W = ((ridge === 'x' ? d : w) + 0.2) * (1 - i / 5), e = s * (L - 0.1), X = ridge === 'x' ? x + e : x, Z = ridge === 'x' ? z : z + e, q = h / 5 + 0.03; k.box(end || C.wall, X, y + i * h / 5 - 0.04, Z, ridge === 'x' ? 0.13 : W, q + 0.05, ridge === 'x' ? W : 0.13); k.box(C.trim, X, y + i * h / 5 + q, Z, ridge === 'x' ? 0.16 : W + 0.03, 0.03, ridge === 'x' ? W + 0.03 : 0.16); } }
  else if (r === 'as') { const e = Math.abs(w - d) + min(w, d) * 0.3; k.swing(C.roof, x, y, z, w, h, d, e); k.box(C.trim, x, y + h - 0.03, z, w >= d ? e + 0.1 : 0.08, 0.07, w >= d ? 0.08 : e + 0.1); for (const s of [-1, 1]) k.cone(C.trim, x + (w >= d ? s * e / 2 : 0), y + h, z + (w >= d ? 0 : s * e / 2), 0.05, 0.16, 6); }
  else if (r === 'am') { if (o.a < 4) { k.hip(C.roof, x, y, z, w, h * 1.35, d, Math.abs(w - d) + min(w, d) * 0.35, 0.12); k.box(C.trim, x, y + h * 1.35 - 0.03, z, w >= d ? Math.abs(w - d) + min(w, d) * 0.4 : 0.07, 0.06, w >= d ? 0.07 : Math.abs(w - d) + min(w, d) * 0.4); } else if (o.a === 5) { k.hip(C.roof, x, y, z, w, h * 0.8, d, Math.abs(w - d) + min(w, d) * 0.3, 0.13); } else { k.taper(C.trim, x, y, z, w + 0.08, h * 0.45, d + 0.08, w * 0.88, d * 0.88); k.box(C.roof, x, y + h * 0.1, z, w + 0.1, 0.07, d + 0.1); k.coping(x, y + h * 0.45, z, w * 0.88, d * 0.88, 0.06, 0.1 + min(w, d) * 0.03); if (comb) { k.taper(C.wall, x, y + h * 0.45, z, w * 0.66, h * 1.1, 0.14, w * 0.5, 0.1); for (let i = -1; i < 2; i++) k.door(C.trim, x + i * w * 0.17, y + h * 0.62, z + 0.07, w * 0.09, h * 0.6); } } }
  else { k.box(C.roof, x, y, z, w, 0.04, d); k.rim(C.wall, x, y, z, w + 0.04, d + 0.04, 0.13, 0.07); if (min(w, d) > 0.42) k.coping(x, y + 0.13, z, w, d, 0.05 + min(w, d) * 0.02, 0.085 + min(w, d) * 0.022); if (o.a === 2) for (const s of [-1, 1]) for (const t of [-1, 1]) k.cone(C.wall, x + s * w * 0.49, y + 0.1, z + t * d * 0.49, 0.08, 0.24, 6); if (o.a > 3) k.box(C.trim, x, y - 0.06, z, w + 0.06, 0.05, d + 0.06); if (dome) { k.cyl(C.wall, x, y + 0.04, z, dome * 0.98, 0.16, dome * 0.98, 16); dome > 0.3 && o.a > 2 ? k.onion(C.dome, x, y + 0.18, z, dome, dome * 1.45) : k.dome(C.dome || C.wall, x, y + 0.18, z, dome * 0.95); k.cone('#d9b24a', x, y + 0.14 + dome * (o.a > 2 && dome > 0.3 ? 1.42 : 0.95), z, 0.03, 0.22, 5); } }
}

/** Walls, windows, door and roof. rise = how high the roof is; own = false where all regions build alike. */
export function body(k, o, x, z, w, h, d, { y = 0, rise = min(w, d) * 0.55, nx = max(1, Math.round(w / 0.5)), nz = max(1, Math.round(d / 0.5)), ny = max(1, Math.round(h / 0.6)), door = 'f', own = true, ridge, dome = 0, top = null, C = tones(o, own), high = 0.42, wide = 0.26, comb, wins = true } = {}) {
  const a = o.a, t = y + 0.08, R = own || a < 5 ? o.r : 'eu', H = h - 0.08;
  if (a === 8) { hull(k, C, x, y, z, w, h, d, { nx, door }); return; } if (C.s) { walls(k, C, x, y, z, w, h, d, { nx, ny, nz, door, top, high, wide, wins }); return; }
  k.box(C.base, x, y, z, w + 0.1, 0.1, d + 0.1);
  if (a < 6) {
    if (R === 'me' && a < 5) k.taper(C.wall, x, t, z, w + 0.06, H, d + 0.06, w, d); else k.box(C.wall, x, t, z, w, H, d);
    if (R === 'eu' && C.frame) { for (const s of [-1, 1]) for (const q of [-1, 1]) k.box(C.trim, x + s * w / 2, t, z + q * d / 2, 0.08, H, 0.08); for (const e of [0.02, H - 0.08]) { k.box(C.trim, x, t + e, z, w + 0.05, 0.07, d + 0.05); } if (a > 1) { const n = Math.round(w / 0.55); for (let i = 1; i < n; i++) k.box(C.trim, x + (i / n - 0.5) * w, t, z, 0.055, H, d + 0.045); const m = Math.round(d / 0.55); for (let i = 1; i < m; i++) k.box(C.trim, x, t, z + (i / m - 0.5) * d, w + 0.045, H, 0.055); } }
    if (R === 'eu' && !C.frame || a === 5 && R !== 'me') { for (const s of [-1, 1]) for (const q of [-1, 1]) k.box(C.trim, x + s * w / 2, t, z + q * d / 2, 0.11, H, 0.11); k.box(C.trim, x, t + H - 0.07, z, w + 0.1, 0.08, d + 0.1); for (let i = 1; i < ny; i++) k.box(C.trim, x, t + H * i / ny, z, w + 0.05, 0.05, d + 0.05); }
    if (R === 'as' && a < 5) { for (const s of [-1, 1]) for (const q of [-1, 1]) k.cyl(C.trim, x + s * (w / 2 + 0.02), t, z + q * (d / 2 + 0.02), 0.055, H, 0.055, 8); const n = max(1, Math.round(w / 0.7)); for (let i = 1; i < n; i++) k.cyl(C.trim, x + (i / n - 0.5) * w, t, z + d / 2 + 0.03, 0.045, H, 0.045, 8); k.box(C.trim, x, t + H - 0.1, z, w + 0.09, 0.08, d + 0.09); }
    if (R === 'am' && a > 1 && a < 5) { k.box(C.trim, x, t + H - 0.16, z, w + 0.05, 0.1, d + 0.05); if (a > 2) k.box(C.trim, x, t, z, w + 0.05, 0.06, d + 0.05); }
    if (R === 'me' && a < 4) { const n = Math.round(w / 0.32); for (let i = 0; i < n; i++) k.beam(C.trim, [x + ((i + 0.5) / n - 0.5) * w, t + H - 0.14, z - d / 2 - 0.1], [x + ((i + 0.5) / n - 0.5) * w, t + H - 0.14, z + d / 2 + 0.12], 0.026, 0.026, 4); }
    if (R === 'me' && a === 5) for (let i = 1; i < H / 0.16; i += 2) k.box(C.trim, x, t + i * 0.16, z, w + 0.012, 0.07, d + 0.012);
    if (wins) k.windows(C.win, x, t + H * 0.1, z, w, H * 0.88, d, nx, ny, nz, { gw: a < 3 ? 0.13 : 0.15, gh: min(0.3, H / ny * 0.42), frame: a > 2 ? C.trim : null, top: R === 'me' && a > 2 ? 'point' : a === 5 || R === 'eu' && a === 4 ? 'round' : 'square' });
    if (door) { const arch = R === 'me' ? 'point' : R === 'eu' && a > 2 ? 'round' : 'square', [X, Z] = door === 'f' ? [x, z + d / 2] : door === 'r' ? [x + w / 2, z] : [x, z + d / 2]; k.door(C.trim, X, t - 0.02, Z, wide + 0.1, high + 0.06, door, arch, 0.045); k.door(C.door, X, t - 0.02, Z, wide, high, door, arch, 0.06); }
    if (top) top(t + H); else roof(k, own ? o : { ...o, r: a < 5 ? o.r : 'eu' }, x, t + H, z, w, rise, d, { ridge, dome, C, comb }); return;
  }
  // concrete and brick, then panels and glass
  k.box(C.wall, x, t, z, w, H, d); const n = max(2, Math.round(w / 0.6)), m = max(2, Math.round(d / 0.6));
  if (a === 6) { for (let i = 0; i <= n; i++) k.box(C.trim, x + (i / n - 0.5) * (w - 0.1), t, z, 0.09, H + 0.03, d + 0.1); for (let i = 0; i <= m; i++) k.box(C.trim, x, t, z + (i / m - 0.5) * (d - 0.1), w + 0.1, H + 0.03, 0.09); k.box(C.trim, x, t + H - 0.05, z, w + 0.12, 0.1, d + 0.12); if (wins) k.windows(C.win, x, t + H * 0.12, z, w, H * 0.8, d, n, ny, m, { gw: 0.36, gh: H / ny * 0.52 }); }
  else { for (let i = 0; i < ny; i++) { k.box(C.win, x, t + H * (i + 0.36) / ny, z, w + 0.03, H / ny * 0.36, d + 0.03); } for (let i = 1; i < n; i++) k.box(C.trim, x + (i / n - 0.5) * w, t, z, 0.04, H, d + 0.05); k.box(C.trim, x, t + H - 0.04, z, w + 0.1, 0.09, d + 0.1); }
  if (door) { const [X, Z] = door === 'r' ? [x + w / 2, z] : [x, z + d / 2]; k.door(C.mark, X, t - 0.03, Z, wide + 0.1, high + 0.05, door, 'square', 0.07); k.door(C.door, X, t - 0.03, Z, wide, high, door, 'square', 0.085); }
  if (top) top(t + H); else { k.box(C.roof, x, t + H, z, w - 0.1, 0.075, d - 0.1); fans(k, C, x, t + H + 0.075, z, w, d); }
}
const fans = (k, C, x, y, z, w, d) => { k.box(C.iron, x - w * 0.2, y, z - d * 0.15, 0.34, 0.16, 0.26); k.cyl(C.trim, x - w * 0.2, y + 0.16, z - d * 0.15, 0.09, 0.03); k.box(C.iron, x + w * 0.22, y, z + d * 0.12, 0.24, 0.12, 0.3); };
/** The armoured shell of the Space Age: cut corners, feet, a belt of light. */
export function hull(k, C, x, y, z, w, h, d, { nx = 3, door = 'f', q = min(w, d) * 0.2 } = {}) {
  if (C.s) { shell(k, C, x, y, z, w, h, d, { nx, door }); return; }
  for (const s of [-1, 1]) for (const t of [-1, 1]) { k.taper(C.trim, x + s * (w / 2 - q * 0.6), y, z + t * (d / 2 - q * 0.6), 0.34, 0.3, 0.34, 0.2, 0.2); }
  k.cut(C.trim, x, y + 0.1, z, w, d, q, [[0, 0.14], [h * 0.2, 0.02], [h * 0.26, 0.02]]); k.cut(C.wall, x, y + 0.1, z, w, d, q, [[h * 0.26, 0], [h * 0.62, 0], [h * 0.9, min(w, d) * 0.13]]); k.cut(C.win, x, y + 0.1, z, w, d, q, [[h * 0.44, -0.015], [h * 0.52, -0.015]]); k.cut(C.trim, x, y + 0.1, z, w * 0.62, d * 0.62, q * 0.6, [[h * 0.88, 0], [h * 0.98, 0.06]]);
  for (let i = 0; i < nx; i++) k.box(C.trim, x + ((i + 0.5) / nx - 0.5) * (w - 2 * q), y + 0.1 + h * 0.3, z, 0.07, h * 0.46, d + 0.06 - h * 0.1); k.cyl(C.iron, x - w * 0.16, y + 0.08 + h * 0.96, z, 0.13, 0.1, 0.1, 8); k.beam(C.trim, [x + w * 0.2, y + h, z - d * 0.12], [x + w * 0.2, y + h + 0.5, z - d * 0.12], 0.02); k.ball('#ff5b3c/*', x + w * 0.2, y + h + 0.52, z - d * 0.12, 0.035, 6);
  if (door) { const [X, Z] = door === 'r' ? [x + w / 2, z] : [x, z + d / 2]; k.on(door, X, y, Z, () => { k.box(C.mark, 0, 0.08, 0.02, 0.5, 0.52, 0.1); k.box(C.door, 0, 0.08, 0.05, 0.38, 0.45, 0.1); k.taper(C.trim, 0, 0, 0.2, 0.5, 0.09, 0.4, 0.5, 0.1); }); }
}

// ── things beside a house ──
export function flag(k, x, y, z, h = 1.1, s = 0.42) { k.beam('#4a3a2a', [x, y, z], [x, y + h, z], 0.022, 0.018); k.ball('#d9b24a', x, y + h + 0.02, z, 0.035, 6); k.mark = (p) => [Math.min(255, Math.max(0, (p[0] - x) / s) * 255), 0, 0, 64]; k.loft('team', [[[x, y + h - s * 0.62, z], [x, y + h - s * 0.62, z + 0.015], [x, y + h, z + 0.015], [x, y + h, z]], [[x + s * 0.5, y + h - s * 0.68, z + 0.07], [x + s * 0.5, y + h - s * 0.68, z + 0.085], [x + s * 0.5, y + h - 0.05, z + 0.085], [x + s * 0.5, y + h - 0.05, z + 0.07]], [[x + s, y + h - s * 0.6, z], [x + s, y + h - s * 0.6, z + 0.015], [x + s, y + h - 0.02, z + 0.015], [x + s, y + h - 0.02, z]]]); k.mark = null; }
export const cloth = (k, x, y, z, w, h, side = 'f', c = 'team', edge = null) => k.on(side, x, y, z, () => { k.box(c, 0, 0, 0.03, w, h, 0.03); if (edge) k.box(edge, 0, h * 0.3, 0.035, w * 0.5, h * 0.3, 0.035); k.box('#4a3a2a', 0, h, 0.03, w + 0.08, 0.035, 0.05); });
export function tree(k, x, z, s = 1, kind = 'oak', y = 0) {
  const T = '#7a6248/w', seed = Math.round(abs(x * 31 + z * 17) * 10) % 40;
  if (kind === 'oak') { k.beam(T, [x, y, z], [x + 0.03 * s, y + 0.46 * s, z], 0.055 * s, 0.034 * s, 6); for (const [a, b, c] of [[0.2, 0.72, 0.06], [-0.17, 0.76, 0.1], [0.02, 0.7, -0.19]]) k.beam(T, [x + 0.02 * s, y + 0.38 * s, z], [x + a * s, y + b * s, z + c * s], 0.026 * s, 0.01 * s, 4); k.plant('oak', x, y, z, s, seed); }
  else if (kind === 'pine') { k.beam(T, [x, y, z], [x, y + 1.0 * s, z], 0.045 * s, 0.012 * s, 6); k.plant('pine', x, y, z, s, seed); }
  else if (kind === 'cypress') { k.beam(T, [x, y, z], [x, y + 0.3 * s, z], 0.03 * s, 0.02 * s, 5); k.plant('cypress', x, y, z, s, seed); }
  else { k.beam('#8a7350/w', [x, y, z], [x + 0.05 * s, y + 0.5 * s, z], 0.05 * s, 0.038 * s, 7); k.beam('#8a7350/w', [x + 0.05 * s, y + 0.49 * s, z], [x + 0.13 * s, y + 0.98 * s, z], 0.039 * s, 0.03 * s, 7); k.plant('palm', x + 0.13 * s, y + 0.97 * s, z, s, seed); }
}
export const wood = (o) => ({ eu: 'oak', am: 'palm', as: 'pine', me: 'palm' })[o.r];
export const bush = (k, x, z, s = 0.2, c = '#6a9a45', y = 0) => k.plant('bush', x, y, z, s, c, 1, Math.round(abs(x * 7 + z * 3) * 10) % 40);
export const crate = (k, x, z, s = 0.2, c = '#a57c48/w', y = 0) => { k.box(c, x, y, z, s, s, s); k.box('#7a5730', x, y + s * 0.4, z, s * 1.04, s * 0.14, s * 1.04); };
export const barrel = (k, x, z, s = 0.2, c = '#8a6237/w', y = 0) => { k.lathe(c, x, y, z, [[s * 0.4, 0], [s * 0.52, s * 0.6], [s * 0.4, s * 1.2]], 9); k.cyl('#4b4238', x, y + s * 0.3, z, s * 0.5, s * 0.1, s * 0.52, 9); };
/** Tree trunks in a heap. */
export function logs(k, x, z, n = 4, L = 0.9, r = 0.08, turn = 0, c = '#8a623a') { k.at(x, 0, z, () => { for (let row = 0; row < n; row++) for (let i = 0; i < n - row; i++) { const X = (i - (n - row - 1) / 2) * r * 2.05, Y = r + row * r * 1.78; k.beam(c, [X, Y, -L / 2], [X, Y, L / 2], r, r, 7); k.beam('#d8b27c', [X, Y, L / 2 - 0.005], [X, Y, L / 2 + 0.006], r * 0.86, r * 0.86, 7); } }, { turn }); }
export function fence(k, pts, c = '#7a5a38', h = 0.28) { for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]], n = max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.42)); for (let j = 0; j <= n; j++) { const X = a[0] + (b[0] - a[0]) * j / n, Z = a[1] + (b[1] - a[1]) * j / n; k.box(c, X, 0, Z, 0.05, h, 0.05); } for (const y of [h * 0.45, h * 0.85]) k.beam(c, [a[0], y, a[1]], [b[0], y, b[1]], 0.02, 0.02, 4); } }
/** Where people used to stand as wooden figures; the game has real ones now. */
export const man = () => {};
export function chimney(k, x, y, z, r, h, c = '#9a5340/b', cap = '#d9cdb4') { k.cyl(c, x, y, z, r, h, r * 0.78, 12); k.cyl(cap, x, y + h - 0.06, z, r * 0.95, 0.1, r * 0.95, 12); k.cyl('#1d1815', x, y + h + 0.04, z, r * 0.6, 0.012, r * 0.6, 12); k.fume(x, y + h + 0.06, z, 0.7 + r * 3); }
export function stall(k, x, z, c1, c2 = '#efe6d0', turn = 0, w = 0.8) { k.at(x, 0, z, () => { for (const s of [-1, 1]) for (const t of [-1, 1]) k.box('#6b4a2c', s * w / 2, 0, t * 0.26, 0.04, t > 0 ? 0.52 : 0.66, 0.04); k.box('#93693d/w', 0, 0, 0.06, w - 0.1, 0.24, 0.32); for (let i = 0; i < 6; i++) k.shed(i % 2 ? c1 : c2, (i - 2.5) * w / 6, 0.54, 0, w / 6, 0.16, 0.56, i % 5 ? 0 : 0.012); for (let i = 0; i < 4; i++) k.lump(['#c9462f', '#e0a52e', '#7fa23c', '#b5562c'][i], (i - 1.5) * w * 0.2, 0.24, 0.08, 0.08, 0.08, i, 6); }, { turn }); }
export function rocks(k, x, z, s, c = '#8f897d', n = 4) { for (let i = 0; i < n; i++) k.lump(c, x + cos(i * 2.4) * s * 0.7, 0, z + sin(i * 2.4) * s * 0.6, s * (0.6 - i * 0.07), s * (0.65 - i * 0.06), i + x, 6); }
export function target(k, x, z, s = 1, turn = 0) { k.at(x, 0, z, () => { k.beam('#6b4a2c', [-0.12 * s, 0, 0.05], [0, 0.55 * s, 0], 0.02); k.beam('#6b4a2c', [0.12 * s, 0, 0.05], [0, 0.55 * s, 0], 0.02); k.beam('#6b4a2c', [0, 0, -0.18 * s], [0, 0.5 * s, 0], 0.02); [[0.2, '#efe6d0'], [0.14, '#c23a2c'], [0.08, '#efe6d0'], [0.035, '#c23a2c']].forEach(([r, c], i) => k.beam(c, [0, 0.36 * s, 0.02], [0, 0.36 * s, 0.06 + i * 0.012], r * s, r * s, 14)); }, { turn }); }
export function tent(k, x, z, w, h, d, c, turn = 0) { k.at(x, 0, z, () => { k.gable(c, 0, 0, 0, w, h, d, { ridge: 'z', over: 0, end: c, thick: 0.02 }); k.plate('#2a2119', 0, 0, d / 2, [[-w * 0.13, 0], [w * 0.13, 0], [0, h * 0.72]], 0.012); }, { turn }); }
export function wheel(k, x, y, z, r, c = '#6b4a2c', spokes = 6, thick = 0.03) { k.ring(c, x, y, z, r, thick, false, 18, 6); for (let i = 0; i < spokes; i++) { const a = i / spokes * PI; k.beam(c, [x - cos(a) * r, y - sin(a) * r, z], [x + cos(a) * r, y + sin(a) * r, z], thick * 0.5, thick * 0.5, 4); } k.beam(c, [x, y, z - 0.07], [x, y, z + 0.07], thick * 1.6, thick * 1.6, 8); }
export function cart(k, x, z, turn = 0, load = '#6f675c') { k.at(x, 0, z, () => { k.taper('#7d5a36/w', 0, 0.12, 0, 0.3, 0.2, 0.42, 0.38, 0.5); k.lump(load, 0, 0.27, 0, 0.18, 0.14, 3); for (const s of [-1, 1]) for (const t of [-1, 1]) k.beam('#3a3028', [s * 0.15, 0.09, t * 0.14], [s * 0.2, 0.09, t * 0.14], 0.09, 0.09, 10); }, { turn }); }
export function lorry(k, x, z, turn = 0, c = '#6d7f4e', box = '#8a9a6a') { k.at(x, 0, z, () => { k.box(c, 0, 0.12, 0.3, 0.32, 0.28, 0.24); k.box('#a9cdd6/g', 0, 0.27, 0.33, 0.33, 0.1, 0.2); k.box(box, 0, 0.12, -0.12, 0.36, 0.36, 0.56); for (const s of [-1, 1]) for (const t of [0.28, -0.05, -0.28]) k.beam('#24221f', [s * 0.13, 0.08, t], [s * 0.19, 0.08, t], 0.08, 0.08, 10); }, { turn }); }
export function tank(k, x, z, turn = 0, c = '#6f7b52', size = 1) { k.at(x, 0, z, () => { for (const s of [-1, 1]) k.box('#33322c', s * 0.19, 0.02, 0, 0.12, 0.15, 0.66); k.taper(c, 0, 0.12, 0, 0.44, 0.12, 0.66, 0.36, 0.5); k.taper(c, 0, 0.24, -0.04, 0.28, 0.12, 0.3, 0.2, 0.22); k.beam(c, [0, 0.3, 0.08], [0, 0.33, 0.52], 0.028, 0.024, 7); k.box('team', 0, 0.36, -0.05, 0.1, 0.02, 0.1); }, { turn, size }); }
/** Pillars in a row. */
export const pillars = (k, c, x, y, z, w, n, r, h, side = 'f') => k.on(side, x, y, z, () => { for (let i = 0; i < n; i++) { const X = n < 2 ? 0 : (i / (n - 1) - 0.5) * w; k.box(c, X, 0, 0, r * 2.6, 0.05, r * 2.6); k.cyl(c, X, 0.05, 0, r, h - 0.1, r * 0.86, 10); k.box(c, X, h - 0.05, 0, r * 2.5, 0.05, r * 2.5); } });
export const sign = (k, x, y, z, str, size, C, ink = '#fff4d8', side = 'f') => k.on(side, x, y, z, () => { const w = (str.length * 4 - 1) * size / 5 + size * 0.7; k.box(C, 0, 0, 0.03, w, size * 1.6, 0.06); k.text(ink, 0, size * 0.3, 0.06, str, size); });
export const solar = (k, x, y, z, w, d, n = 2, tilt = 0.42) => { for (let i = 0; i < n; i++) k.at(x + ((i + 0.5) / n - 0.5) * w, y + 0.1, z, () => { k.box('#1f3f66/g', 0, 0, 0, w / n - 0.05, 0.02, d); k.box('#c8d2d6', 0, -0.015, 0, w / n - 0.02, 0.02, d + 0.03); }, { tilt }); };
export function dish(k, x, y, z, r, c = '#e6e9e8', turn = 0.4, tilt = -0.7) { k.cyl('#8b969c', x, y, z, r * 0.16, r * 0.55, r * 0.12, 8); k.at(x, y + r * 0.7, z, () => { const n = 16, R = [0.05, 0.4, 0.75, 1].map((q) => Array.from({ length: n }, (_, i) => { const a = -i / n * 2 * PI; return [cos(a) * r * q, sin(a) * r * q, q * q * r * 0.34]; })); k.loft(c, R, false); k.beam('#6b767c', [0, 0, 0.02], [0, 0, r * 0.75], r * 0.03); k.ball('#ef7d2b', 0, 0, r * 0.76, r * 0.07, 6); }, { turn, tilt }); }
export function glasshouse(k, x, z, w, h, d, { frame = '#eef2f0', glass = '#bfe3dc/g', crop = '#5f9d3f', turn = 0 } = {}) { k.at(x, 0, z, () => { for (let i = 0; i < 3; i++) k.box(crop, (i - 1) * w * 0.3, 0, 0, w * 0.18, h * 0.4, d * 0.9); k.vault(glass, 0, 0, 0, w, h, d, 'z', 8); const n = Math.max(2, Math.round(d / 0.4)); for (let i = 0; i <= n; i++) k.at(0, 0, (i / n - 0.5) * d, () => k.at(0, 0, 0, () => k.ring(frame, 0, 0, 0, w / 2, 0.022, false, 10, 5, 0.5), { size: [1, h / (w / 2), 1] })); k.beam(frame, [0, h, -d / 2], [0, h, d / 2], 0.022); }, { turn }); }
