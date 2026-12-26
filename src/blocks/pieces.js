// Walls are drawn three tiles long and gates with a bit of wall on both sides, but in the game a wall is laid tile by tile and turns where one likes.
// This cuts the long pieces up: the middle for a straight tile, half of it for every neighbour of a corner, and the pier at the end for what stands on its own.
const { hypot } = Math;
/** Neighbours of a piece of wall, added up: east 1, west 2, south 4, north 8. PIER asks for a pier in a straight run, TURNED for a gate that is walked through from east to west. */
export const EAST = 1, WEST = 2, SOUTH = 4, NORTH = 8, PIER = 16, TURNED = 32;

/** [from, to] = the stretch that may be repeated without end, [middle, end] = the last pier. */
const cuts = (o) => (o.a < 3 ? [-0.5, 0.5, 1.2, 1.46] : o.a < 5 ? [-0.5, 0.5, 1.25, 1.51] : o.a < 6 ? [0.2, 1.02, 1.25, 1.55] : { fm6: [-0.458, 0.458, 1.375, 1.49], fm7: [-0.47, 0.47, 1.2, 1.46], fm8: [0.16, 1.14, 1.3, 1.46], ws6: [-0.685, 0.685, 1.37, 1.5], ws7: [-0.48, 0.48, 1.2, 1.46], ws8: [0.12, 1.24, 1.36, 1.48], co6: [-0.45, 0.45, 1.35, 1.49], co7: [-0.42, 0.45, 1.2, 1.46], co8: [-0.47, 0.47, 1.2, 1.47] }[o.l + o.a]);
/** How far a gate reaches to both sides without its bit of wall. */
const reach = (o) => (o.a < 2 ? 0.6 : o.a < 5 ? 0.9 : o.a < 6 ? { eu: [0.92, 1.03], am: 1.05, as: 1.06, me: 1.05 }[o.r]?.[o.p] ?? 1.05 : 1.03);

/** What lies between x0 and x1 of src, laid between y0 and y1 (the other way round when y1 < y0), sized and turned, put into out. */
function lay(out, src, x0, x1, y0, y1, { turn = false, high = 1, deep = 1 } = {}) {
  const s = (y1 - y0) / (x1 - x0), flip = s < 0, { pos, nor, col, pan } = src, n = pos.length / 9;
  const put = (v) => { const x = y0 + (v[0] - x0) * s, y = v[1] * high, z = v[2] * deep; let a = v[3] / s, b = v[4] / high, c = v[5] / deep; const l = hypot(a, b, c) || 1; a /= l; b /= l; c /= l; if (turn) { out.pos.push(z, y, -x); out.nor.push(c, b, -a); } else { out.pos.push(x, y, z); out.nor.push(a, b, c); } out.pan.push(v[6], v[7], v[8], v[9]); };
  const cut = (poly, at, side) => { const o = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], da = (a[0] - at) * side, db = (b[0] - at) * side; if (da >= 0) o.push(a); if ((da > 0 && db < 0) || (da < 0 && db > 0)) { const t = da / (da - db); o.push(a.map((v, i) => (i > 7 ? v : v + (b[i] - v) * t))); } } return o; };
  for (let t = 0; t < n; t++) {
    let p = [0, 1, 2].map((c) => [pos[t * 9 + c * 3], pos[t * 9 + c * 3 + 1], pos[t * 9 + c * 3 + 2], nor[t * 9 + c * 3], nor[t * 9 + c * 3 + 1], nor[t * 9 + c * 3 + 2], pan[t * 12 + c * 4], pan[t * 12 + c * 4 + 1], pan[t * 12 + c * 4 + 2], pan[t * 12 + c * 4 + 3]]);
    const lo = Math.min(p[0][0], p[1][0], p[2][0]), hi = Math.max(p[0][0], p[1][0], p[2][0]); if (hi <= x0 || lo >= x1) continue; if (lo < x0) p = cut(p, x0, 1); if (hi > x1 && p.length) p = cut(p, x1, -1);
    for (let i = 1; i + 1 < p.length; i++) { put(p[0]); if (flip) { put(p[i + 1]); put(p[i]); } else { put(p[i]); put(p[i + 1]); } for (let c = 0; c < 3; c++) for (let j = 0; j < 4; j++) out.col.push(col[t * 12 + j]); }
  }
  for (const [kind, x, y, z, ...how] of src.greens) if (x >= x0 && x < x1) { const X = y0 + (x - x0) * s, Z = z * deep; out.greens.push(turn ? [kind, Z, y * high, -X, ...how] : [kind, X, y * high, Z, ...how]); }
}
/** Turns the long piece in k into the one for this tile. m = its neighbours. */
export function tile(k, key, o, m) {
  const src = { pos: k.pos, nor: k.nor, col: k.col, pan: k.pan, greens: k.greens }, out = { pos: [], nor: [], col: [], pan: [], greens: [] };
  if (key === 'gate' || key === 'picket') { const c = reach(o), w = 0.62; lay(out, src, -c, c, -w, w, { turn: !!(m & TURNED), high: key === 'picket' ? 0.92 : 0.82, deep: Math.min(1, w / c * 1.1) }); }
  else if (key === 'palisade') { stakes(k, m); return; }
  else {
    const [a, b, c, end] = cuts(o), mid = (a + b) / 2, n = m & 15, straight = n === 3 || n === 12, pier = (turn) => { for (const s of [-1, 1]) lay(out, src, c, end, 0, s * (end - c), { turn, high: 1.012, deep: 1.012 }); };
    if (n === 3) lay(out, src, a, b, -0.5, 0.5); else if (n === 12) lay(out, src, a, b, -0.5, 0.5, { turn: true });
    else { if (n & EAST) lay(out, src, mid, b, 0, 0.5); if (n & WEST) lay(out, src, a, mid, -0.5, 0); if (n & NORTH) lay(out, src, mid, b, 0, 0.5, { turn: true }); if (n & SOUTH) lay(out, src, a, mid, -0.5, 0, { turn: true }); }
    if (!straight || m & PIER) pier(n === 12 || n === 4 || n === 8);
  }
  Object.assign(k, out);
}
/** Stakes need no cutting: one in the middle and more towards every neighbour. */
function stakes(k, m) {
  k.pos = []; k.nor = []; k.col = []; k.pan = []; const one = (x, z, i) => { const h = 0.62 + (i * 7 % 5) * 0.025, q = 0.012 * ((i * 3 % 5) - 2); k.cyl(i % 3 ? '#7d5c39/w' : '#73532f/w', x, 0, z, 0.095, h, 0.085, 7); k.cone('#94714a', x + q * 0.5, h, z, 0.085, 0.17, 7); }; one(0, 0, m);
  for (const [bit, x, z] of [[EAST, 1, 0], [WEST, -1, 0], [SOUTH, 0, 1], [NORTH, 0, -1]]) { if (!(m & bit)) continue; for (let i = 1; i < 3; i++) one(x * i * 0.19 + z * (i % 2) * 0.02, z * i * 0.19 + x * (i % 2) * 0.02, i + bit); one(x * 0.5, z * 0.5, 3 + (bit & 5 ? 1 : 0)); for (const y of [0.2, 0.48]) k.beam('#5a4028', [z * 0.1, y, x * -0.1], [x * 0.5 + z * 0.1, y, z * 0.5 - x * 0.1], 0.03); }
}
