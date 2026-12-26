// The player's colour. In a strategy game one must see at a glance whose building it is, so every building wears its owner's colour where the camera
// looks: bands along its roofs, the edge of flat roofs, cloths, awnings and standards, always with a thin line beside it that sets it off.
// Nothing else on a building may look like the colour of some player: paint that comes too near is toned down here.
import { Kit } from './kit.js';
import { TEAM } from './teams.js'; import { skinOf, paneOf, SKIN } from './skins.js';
const { min, max, hypot, abs, cbrt, cos, sin, round } = Math, TAU = Math.PI * 2;

const lin = (v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4, unlin = (v) => 255 * max(0, min(1, v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055));
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
/** Lightness and two axes of colour, as the eye judges them. */
export const eye = ([R, G, B]) => { const r = lin(R), g = lin(G), b = lin(B), l = cbrt(0.4122 * r + 0.5363 * g + 0.0815 * b), m = cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b), s = cbrt(0.0883 * r + 0.2817 * g + 0.63 * b); return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s]; };
const back = ([L, a, b]) => { const l = (L + 0.3963 * a + 0.2158 * b) ** 3, m = (L - 0.1056 * a - 0.0639 * b) ** 3, s = (L - 0.0895 * a - 1.2914 * b) ** 3; return [4.0767 * l - 3.3077 * m + 0.231 * s, -1.2684 * l + 2.6098 * m - 0.3413 * s, -0.0042 * l - 0.7034 * m + 1.7076 * s].map(unlin); };
const LOUD = TEAM.map((h) => eye(rgb(h))).filter(([, a, b]) => hypot(a, b) > 0.05), calmed = new Map();
/** The same paint, with less colour in it the nearer it comes to that of a player. */
export function calm(h) {
  let c = calmed.get(h); if (c) return c; c = rgb(h); const [L, a, b] = eye(c); let d = 1; for (const [l, p, q] of LOUD) d = min(d, hypot((L - l) * 0.55, a - p, b - q));
  const t = max(0, min(1, (d - 0.035) / 0.085)), f = 0.56 + 0.44 * t * t * (3 - 2 * t); if (f < 1) c = back([L, a * f, b * f]).map(Math.round); calmed.set(h, c); return c;
}

export class Painted extends Kit {
  constructor(team, loud = false, v = 0) { super(team); this.loud = loud; this.v = v; this.flip = false; this.bright = eye(rgb(team))[0] > 0.7; this.words = { team, edge: this.bright ? '#3b342c' : '#f1e8d3', gild: this.bright ? '#4a3a24' : '#d9a82f' }; this.line = this.bright ? 0.065 : 0.03; }
  dip(c) {
    let p = this.pots.get(c); if (!p) { super.dip(c.replace(/^[a-z]+/, (w) => this.words[w] || w)); p = this.c.slice(); const own = c.startsWith('team'); if (own) p[3] += 1; else if (!this.loud && c[0] === '#' && !c.endsWith('*') && !c.endsWith('!')) { const q = this.aged(calm(c.slice(0, 7)), c); p[0] = q[0]; p[1] = q[1]; p[2] = q[2]; } if (p[3] < 160 && !this.loud) p[3] += skinOf(c, p, this.era) * 2; else if (p[3] >= 160 && p[3] < 192) p[3] += paneOf(this.era) * 2; if (!own && p[3] >> 5 === 1 && [SKIN.slate, SKIN.shingles].includes((p[3] & 31) >> 1)) { const g = p[0] * 0.3 + p[1] * 0.59 + p[2] * 0.11; for (let i = 0; i < 3; i++) p[i] = Math.round(p[i] + (g - p[i]) * 0.62); /* slate is grey stone; blue would belong to a player */ } this.pots.set(c, p); } this.c = p;
  }
  /** A window is a pane with bars, not a dark spot: whatever fills it knows how far it is from the frame. */
  windows(c, x, y, z, w, h, d, nx, ny, nz, q = {}) { this.pane = c = c.includes('/') || this.loud ? c : c + '/g'; super.windows(c, x, y, z, w, h, d, nx, ny, nz ?? nx, q); this.pane = null; return this; }
  door(c, x, y, z, w, h, side = 'f', top = 'square', thick = 0.03) {
    const glass = c === this.pane || c.endsWith('/g'); if (glass) { const seed = 1 + (this.panes = ((this.panes || 0) * 97 + 41) % 251), t = (v) => Math.max(0, Math.min(255, Math.round(v * 255))); this.mark = (p) => [t(p[0] / w + 0.5), t(p[1] / h), seed, 255]; } else if (y < 0.25 && h > 0.3 && w > 0.12) this.entry(x, z, side);
    super.door(c, x, y, z, w, h, side, top, thick); this.mark = null; return this;
  }
  /** Where people go in and out: nothing is put down in front of it. */
  entry(x, z, side) { const { A, T } = this, [u, v] = { f: [0, 1], b: [0, -1], r: [1, 0], l: [-1, 0] }[side], X = A[0] * x + A[2] * z + T[0], Z = A[6] * x + A[8] * z + T[2]; (this.ways ||= []).push([X, Z, A[0] * u + A[2] * v, A[6] * u + A[8] * v]); }
  /** A stick is one piece of timber, not a wall of boards. */
  beam(c, ...q) { const had = this.pots; if (!c.endsWith('/w')) return super.beam(c, ...q); this.pots = this.sticks ||= new Map(); this.dip(c); this.c[3] = (this.c[3] & 0xe1) | (SKIN.timber * 2); super.beam(c, ...q); this.pots = had; return this; }
  /** Where rafters lie, for the day the roof burns. */
  frame(x, y, z, q) { const { A, T } = this; (this.frames ||= []).push({ A, T: [0, 1, 2].map((i) => T[i] + A[i * 3] * x + A[i * 3 + 1] * y + A[i * 3 + 2] * z), ...q }); }
  done() { return Object.assign(super.done(), { frames: this.frames || [], ways: this.ways || [] }); }
  /** Every house was painted in another year: walls and roofs a little lighter or darker, warmer or colder than next door. */
  aged(q, c) { if (!this.v || c.endsWith('/g') || c.endsWith('/t')) return q; const n = (i) => { const s = sin(this.v * 91.7 + i * 47.3 + (tiled(c) ? 13 : c.length + parseInt(c.slice(1, 3), 16) * 0.37)) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; }, m = tiled(c) ? 0.17 : 0.075, f = 1 + n(1) * m, w = n(2) * m * 0.4; return [q[0] * (f + w), q[1] * f, q[2] * (f - w)].map((v) => max(0, min(255, Math.round(v)))); }
  /** Swaps front and right side of whatever comes next: the same house, with its door to the other street. */
  swap() { this.A = [0, 0, 1, 0, 1, 0, 1, 0, 0]; this.N = this.A; this.flip = true; }
  straight() { this.A = this.N = [1, 0, 0, 0, 1, 0, 0, 0, 1]; this.T = [0, 0, 0]; this.flip = false; }
  at(x, y, z, fn, q) { const f = this.flip; super.at(x, y, z, () => { const A = this.A; this.flip = A[0] * (A[4] * A[8] - A[5] * A[7]) - A[1] * (A[3] * A[8] - A[5] * A[6]) + A[2] * (A[3] * A[7] - A[4] * A[6]) < 0; fn(this); }, q); this.flip = f; return this; }
  tri(a, b, c, n = null) { return this.flip ? super.tri(a, c, b, n && [n[0], n[2], n[1]]) : super.tri(a, b, c, n); }
  text(c, x, y, z, str, size, side = 'f', thick = 0.03) { return this.flip ? this.at(x, y, z, () => super.text(c, 0, 0, 0, str, size, 'f', thick), { turn: { f: 0, r: Math.PI / 2, b: Math.PI, l: -Math.PI / 2 }[side], size: [-1, 1, 1] }) : super.text(c, x, y, z, str, size, side, thick); }
  /** Leaves, fruit and heaps keep the colours they grew in. */
  lump(c, ...q) { if (!this.loud && q[3] >= 0.07 && leafy(c)) return this.plant('bush', q[0], q[1], q[2], q[3], c, (q[4] || q[3]) / q[3], round((q[5] || 1) * 7) % 40); const l = this.loud, had = this.pots; if (l) return super.lump(c, ...q); this.loud = true; this.pots = this.wild ||= new Map(); super.lump(c, ...q); this.loud = false; this.pots = had; return this; }

  // ── roofs: a band of the player's tiles along the lower edge, and a ridge ──
  gable(c, x, y, z, w, h, d, q = {}) {
    super.gable(c, x, y, z, w, h, d, q); const { ridge = 'x', over = 0.1, band = tiled(c) } = q, L = (ridge === 'x' ? w : d) / 2 + over + 0.012, W = (ridge === 'x' ? d : w) / 2; if (min(w, d) > 0.3) this.frame(x, y, z, { w, h, d, ridge }); if (!band || min(w, d) < 0.42) return this;
    const s = h / W, a = W + over, S = hypot(a, a * s), b = wide(min(w, d), S) / S, P = (t, e, o, u) => [o * L, h - s * a * t + u, e * a * t], strip = (p, t0, t1, u) => { this.dip(p); for (const e of [1, -1]) { const A = P(t0, e, -1, u), B = P(t0, e, 1, u), C = P(t1, e, 1, u), D = P(t1, e, -1, u); e > 0 ? this.quad(D, C, B, A) : this.quad(A, B, C, D); } };
    return this.at(x, y, z, () => { strip('team/r', 1 - b, 1.002, 0.016); strip('edge', 1 - b - this.line / S, 1 - b, 0.014); strip('team', 0, 0.075 / S, 0.03); }, { turn: ridge === 'x' ? 0 : Math.PI / 2 });
  }
  hip(c, x, y, z, w, h, d, r = 0, over = 0.1, band = tiled(c)) {
    super.hip(c, x, y, z, w, h, d, r, over); if (min(w, d) > 0.3) this.frame(x, y, z, { w, h, d, r, ridge: w >= d ? 'x' : 'z' }); if (!band || min(w, d) < 0.42) return this; const W = w / 2 + over, D = d / 2 + over, e = r / 2, S = hypot(min(W, D), h), b = wide(min(w, d), S) / S;
    const [w1, d1] = w >= d ? [e, 0] : [0, e], R = (t, u) => { const A = W + (w1 - W) * t + 0.01, B = D + (d1 - D) * t + 0.01, v = h * t + u; return [[x - A, y + v, z + B], [x + A, y + v, z + B], [x + A, y + v, z - B], [x - A, y + v, z - B]]; }; this.loft('team/r', [R(0, 0.004), R(b, 0.016)], false); return this.loft('edge', [R(b, 0.015), R(b + this.line / S, 0.015)], false);
  }
  swing(c, x, y, z, w, h, d, r = 0, q = {}) {
    super.swing(c, x, y, z, w, h, d, r, q); const { over = 0.22, lift = 0.16, band = tiled(c) } = q; if (!band || min(w, d) < 0.42) return this;
    const n = 4, R = (a, b, v, l) => { const o = []; for (const [p, q] of [[[-1, 1], [1, 1]], [[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]]]) for (let i = 0; i < n; i++) { const t = i / n, m = abs(t - 0.5) * 2; o.push([x + (p[0] + (q[0] - p[0]) * t) * a, y + v + l * m ** 3, z + (p[1] + (q[1] - p[1]) * t) * b]); } return o; }, W = w / 2 + over, D = d / 2 + over, e = r / 2, long = w >= d;
    const A = [W, D, 0, lift], B = [W * 0.72 + (long ? e * 0.28 : 0), D * 0.68 + (long ? 0 : e * 0.28), h * 0.24, lift * 0.25], S = hypot(min(A[0] - B[0], A[1] - B[1]), B[2]), mix = (t, u) => A.map((v, i) => v + (B[i] - v) * t + (i < 2 ? 0.01 : i === 2 ? u : 0)), b = min(0.92, wide(min(w, d), S * 3) / S); this.loft('team/r', [R(...mix(0, 0.004)), R(...mix(b, 0.018))], false); return this.loft('edge', [R(...mix(b, 0.017)), R(...mix(min(1, b + this.line * 1.1 / S), 0.017))], false);
  }
  /** The edge of a flat roof: a coping in the player's colour on a thin line. */
  coping(x, y, z, w, d, h = 0.085, t = 0.1) { this.rim('edge', x, y - this.line, z, w + 0.02, d + 0.02, this.line, t); if (this.bright) this.rim('edge', x, y - 0.02, z, w + 0.05 - 2 * t, d + 0.05 - 2 * t, 0.035, 0.05); return this.rim('team', x, y, z, w + 0.05, d + 0.05, h, t); }
  /** A big cloth on a wall: x, y, z is the middle of its lower edge. */
  cloth(x, y, z, w, h, side = 'f') { return this.on(side, x, y, z, () => { this.box('edge', 0, -this.line * 0.8, 0.02, w + this.line * 1.7, h + this.line * 0.8, 0.03); this.box('team', 0, 0, 0.032, w, h, 0.035); this.box('#4a3a2a', 0, h, 0.03, w + 0.12, 0.04, 0.06); }); }
  /** A standard on a pole of its own, turned so that the camera sees all of it. */
  standard(x, z, h = 1.3, w = 0.34, l = w * 1.7, y = 0) { this.box('#4a3a2a', x, y, z, 0.045, h, 0.045); return this.at(x, y + h - l - 0.05, z, () => { this.box('edge', 0, -this.line * 0.9, 0.035, w + this.line * 1.8, l + this.line * 0.9, 0.02); this.box('team', 0, 0, 0.035, w, l, 0.03); this.box('#4a3a2a', 0, l, 0.03, w + 0.12, 0.04, 0.05); }, { turn: Math.PI / 4 }); }

  /** One slope: the band runs along its lower edge. */
  shed(c, x, y, z, w, h, d, over = 0.08) { super.shed(c, x, y, z, w, h, d, over); if (tiled(c) && min(w, d) > 0.42) { const a = w / 2 + over + 0.01, b = d / 2 + over, P = (t, u) => [y + h * t + u, z + b - 2 * b * t], B = min(0.5, wide(min(w, d), 9) / (2 * b)); for (const [p, s, e] of [['team/r', -0.01, B], ['edge', B, B + this.line]]) { const [q, r] = [P(s, 0.014), P(e, 0.014)]; this.dip(p); this.quad([x - a, ...q], [x + a, ...q], [x + a, ...r], [x - a, ...r]); } } return this; }
  /** Hangs a cloth on whatever stands there: side as seen from outside, u along it, y its lower edge. */
  drape(side, u, y, w, h, at = 9) {
    const { pos } = this, s = side === 'r' || side === 'l' ? [2, side === 'r' ? -1 : 1, 0, side === 'r' ? 1 : -1] : [0, side === 'f' ? 1 : -1, 2, side === 'f' ? 1 : -1], [I, i, J, j] = s; let far = -9;
    for (let t = 0; t < pos.length; t += 9) { const p = [0, 3, 6].map((q) => [pos[t + q + I] * i, pos[t + q + 1], pos[t + q + J] * j]), [a, b, c] = p, D = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (abs(D) < 1e-7) continue; for (const e of [-0.45, 0, 0.45]) for (const f of [0.05, 0.5, 0.95]) { const X = u + e * w, Y = y + f * h, m = ((b[0] - X) * (c[1] - Y) - (c[0] - X) * (b[1] - Y)) / D, n = ((c[0] - X) * (a[1] - Y) - (a[0] - X) * (c[1] - Y)) / D, o = 1 - m - n; if (m < 0 || n < 0 || o < 0) continue; const d = m * a[2] + n * b[2] + o * c[2]; if (d > far && d < at) far = d; } }
    if (far > -9) { const X = u * i, Z = far * j; I === 0 ? this.cloth(X, y, Z, w, h, side) : this.cloth(Z, y, X, w, h, side); } return this;
  }
  /** A round shield on the front. */
  shield(x, y, z, r = 0.14) { this.beam('edge', [x, y, z], [x, y, z + 0.03], r + 0.025, r + 0.025, 14); this.beam('team', [x, y, z], [x, y, z + 0.05], r, r * 0.9, 14); return this.ball('gild', x, y, z + 0.05, r * 0.24, 7); }

  // ── round roofs ──
  cone(c, x, y, z, r, h, n) { super.cone(c, x, y, z, r, h, n); if (tiled(c) && r > 0.24) { const b = min(0.4, 0.1 + (0.1 + r * 0.06) / hypot(r, h)); this.lathe('team/r', x, y, z, [[r + 0.012, 0.004], [r * (1 - b) + 0.012, h * b + 0.012]], n || 14, (n || 14) > 7); this.lathe('edge', x, y, z, [[r * (1 - b) + 0.012, h * b + 0.011], [r * (0.96 - b) + 0.012, h * (b + 0.04) + 0.011]], n || 14, (n || 14) > 7); } return this; }
  dome(c, x, y, z, r, h = r, n = 16) { super.dome(c, x, y, z, r, h, n); if (r > 0.34) { const a = 0.24, R = r + 0.014; this.lathe('team', x, y, z, [[R, 0], [R, h * 0.03], [R * cos(a), (h + 0.014) * sin(a)]], n); this.lathe('edge', x, y, z, [[R * cos(a), (h + 0.014) * sin(a)], [R * cos(a + 0.05), (h + 0.014) * sin(a + 0.05)]], n); } return this; }
  /** Barrel roofs: a painted hoop at either end. */
  vault(c, x, y, z, w, h, d, ridge = 'x', n = 10) {
    super.vault(c, x, y, z, w, h, d, ridge, n); const L = ridge === 'x' ? w : d, W = ridge === 'x' ? d : w; if (min(L, W) < 0.6) return this; const b = /\/[gt]$/.test(c) ? 0.07 : 0.1 + L * 0.045, G = 1 + 0.022 / (W / 2), hoop = (p, u, v, q) => super.vault(p, ridge === 'x' ? x + u : x, y, ridge === 'x' ? z : z + u, ridge === 'x' ? v : w * q, h * q, ridge === 'x' ? d * q : v, ridge, n);
    for (const e of [-1, 1]) { hoop('team', e * (L - b) / 2, b + 0.012, G); if (b > 0.08) hoop('edge', e * (L / 2 - b - 0.012), 0.03, G * 0.997); } return this;
  }
  /** The teeth of a factory: the upper part of every slope. */
  saw(c, glass, x, y, z, w, h, d, n) { super.saw(c, glass, x, y, z, w, h, d, n); const q = d / n, X = w / 2 + 0.01, u = 0.012; for (let i = 0; i < n; i++) { const z1 = z + d / 2 - (i + 0.12) * q, L = q * 0.88, P = (t) => [y + h * (1 - t) + u, z1 - L * t], [a, b, e] = [P(-0.02), P(0.36), P(0.42)]; this.dip('team'); this.quad([x - X, a[0], a[1]], [x + X, a[0], a[1]], [x + X, b[0], b[1]], [x - X, b[0], b[1]]); this.dip('edge'); this.quad([x - X, b[0], b[1]], [x + X, b[0], b[1]], [x + X, e[0], e[1]], [x - X, e[0], e[1]]); } return this; }

  // ── flat roofs, wherever they are: whoever builds one need not think of the paint ──
  taper(c, x, y, z, w, h, d, w2, d2) { super.taper(c, x, y, z, w, h, d, w2, d2); if (min(w2, d2) > 0.5) this.roofed(c, [[x - w2 / 2, z + d2 / 2], [x + w2 / 2, z + d2 / 2], [x + w2 / 2, z - d2 / 2], [x - w2 / 2, z - d2 / 2]], y + h); return this; }
  cut(c, x, y, z, w, d, q, steps) { super.cut(c, x, y, z, w, d, q, steps); const [v, g] = steps[steps.length - 1], a = w / 2 - g, b = d / 2 - g, t = min(q, a, b); if (min(a, b) > 0.25) this.roofed(c, [[-a, b - t], [-a + t, b], [a - t, b], [a, b - t], [a, t - b], [a - t, -b], [t - a, -b], [-a, t - b]].map(([u, w]) => [x + u, z + w]), y + v); return this; }
  lathe(c, x, y, z, prof, n = 14, round = true) { super.lathe(c, x, y, z, prof, n, round); const [r, h] = prof[prof.length - 1]; if (r > 0.27) this.roofed(c, Array.from({ length: n }, (_, i) => [x + r * cos(-i / n * TAU), z + r * sin(-i / n * TAU)]), y + h); return this; }
  roofed(c, P, y) { const { A, T } = this; if (abs(A[3]) + abs(A[5]) > 1e-6 || A[4] <= 0 || /^(team|edge)|\/[gt*]$/.test(c)) return; const at = P.map(([u, v]) => [A[0] * u + A[1] * y + A[2] * v + T[0], A[6] * u + A[7] * y + A[8] * v + T[2]]).filter((p, i, a) => { const q = a[(i + 1) % a.length]; return hypot(p[0] - q[0], p[1] - q[1]) > 0.02; }); if (this.flip) at.reverse(); (this.tops ||= []).push({ y: A[4] * y + T[1], P: at }); }
  /** Goes over the finished building from above and paints the edges of all flat roofs that lie open. */
  finish(most = 6) {
    const tops = (this.tops || []).filter((t) => t.y > 0.42 && t.P.length > 2); if (!tops.length) return this; const n = 150, u = 25, H = new Float32Array(n * n).fill(-9), { pos } = this, I = (v) => v * u + n / 2;
    for (let t = 0; t < pos.length; t += 9) { const ax = I(pos[t]), az = I(pos[t + 2]), bx = I(pos[t + 3]), bz = I(pos[t + 5]), cx = I(pos[t + 6]), cz = I(pos[t + 8]), D = (bx - ax) * (cz - az) - (cx - ax) * (bz - az); if (abs(D) < 1e-6) continue; const x1 = min(n - 1, max(ax, bx, cx)), z1 = min(n - 1, max(az, bz, cz)); for (let z = max(0, Math.ceil(min(az, bz, cz))); z <= z1; z++) for (let x = max(0, Math.ceil(min(ax, bx, cx))); x <= x1; x++) { const p = ((bx - x) * (cz - z) - (cx - x) * (bz - z)) / D, q = ((cx - x) * (az - z) - (ax - x) * (cz - z)) / D, r = 1 - p - q; if (p < 0 || q < 0 || r < 0) continue; const y = p * pos[t + 1] + q * pos[t + 4] + r * pos[t + 7], i = z * n + x; if (y > H[i]) H[i] = y; } }
    const seen = ({ P, y }) => { const Q = shift(P, -0.055); let all = 0, open = 0; Q.forEach((a, i) => { const b = Q[(i + 1) % Q.length], m = max(1, Math.round(hypot(a[0] - b[0], a[1] - b[1]) / 0.06)); for (let j = 0; j < m; j++) { const h = H[Math.round(I(a[1] + (b[1] - a[1]) * j / m)) * n + Math.round(I(a[0] + (b[0] - a[0]) * j / m))]; all++; if (h < y + 0.045 && h > y - 0.03) open++; } }); return open / all; }, round = (P) => P.reduce((l, a, i) => l + hypot(a[0] - P[(i + 1) % P.length][0], a[1] - P[(i + 1) % P.length][1]), 0), mid = (P) => [0, 1].map((i) => P.reduce((v, p) => v + p[i], 0) / P.length);
    const open = tops.filter((t) => seen(t) > 0.72).map((t) => ({ ...t, L: round(t.P), M: mid(t.P) })).sort((a, b) => b.L - a.L), done = [];
    for (const t of open) { if (done.length >= most) break; if (done.some((q) => abs(q.y - t.y) < 0.2 && hypot(q.M[0] - t.M[0], q.M[1] - t.M[1]) < 0.35)) continue; done.push(t); const s = t.L / 4, h = 0.055 + s * 0.016, b = min(s * 0.24, 0.085 + s * 0.036), ring = (P, y) => P.map(([x, z]) => [x, y, z]), out = shift(t.P, 0.02), inn = shift(t.P, -b); this.loft('edge', [ring(shift(t.P, 0.012), t.y - this.line * 1.15), ring(shift(t.P, 0.012), t.y)], false); this.loft('team', [ring(out, t.y), ring(out, t.y + h), ring(inn, t.y + h), ring(inn, t.y)], false); if (this.bright) this.loft('edge', [ring(inn, t.y + 0.012), ring(shift(t.P, -b - 0.05), t.y + 0.012)], false); }
    return this;
  }
}
/** The same outline, wider by d. */
const shift = (P, d) => { const c = [0, 1].map((i) => P.reduce((v, p) => v + p[i], 0) / P.length), n = P.length, out = (a, b) => { const l = hypot(b[0] - a[0], b[1] - a[1]) || 1; let q = [(b[1] - a[1]) / l, (a[0] - b[0]) / l]; if (q[0] * ((a[0] + b[0]) / 2 - c[0]) + q[1] * ((a[1] + b[1]) / 2 - c[1]) < 0) q = [-q[0], -q[1]]; return q; }; return P.map((p, i) => { const u = out(P[(i + n - 1) % n], p), v = out(p, P[(i + 1) % n]), k = d / max(0.3, 1 + u[0] * v[0] + u[1] * v[1]); return [p[0] + (u[0] + v[0]) * k, p[1] + (u[1] + v[1]) * k]; }); };
const leafy = (c) => { const [r, g, b] = rgb(c.slice(0, 7)); return g > r * 1.06 && g > b * 1.25; };
const tiled = (c) => c.endsWith('/r'), wide = (size, slope) => min(slope * 0.4, 0.13 + size * 0.09);

/** What wears the colour besides the roofs: cloths on walls and towers, standards at camps, fields and on the water. a = age, r = region. */
export const WEAR = {
  wall: (k) => { for (const s of 'fb') for (const u of [-0.72, 0, 0.72]) k.drape(s, u, 0.16, 0.34, 0.46); },
  gate: (k, a) => { for (const s of 'fb') for (const u of [-0.62, 0.62]) k.drape(s, u, 0.42, 0.3, a < 6 ? 0.66 : 0.4); },
  palisade: (k) => { for (let i = -2; i < 3; i++) k.shield(i * 0.56, 0.42, 0.11, 0.15); }, picket: (k) => { for (const x of [-1.2, -0.8, 0.8, 1.2]) k.shield(x, 0.42, 0.11, 0.14); },
  tower: (k, a) => { for (const s of 'fr') k.drape(s, 0, 0.62, 0.3, 0.55 + min(2, a - 2) * 0.15); }, guntower: (k) => { for (const s of 'fr') k.drape(s, 0, 0.55, 0.32, 0.75); },
  outpost: (k, a, r) => { if (a > 5) k.standard(0.3, -0.3, 1.5, 0.32); else if (r === 'me' || r === 'am') for (const s of 'fr') k.drape(s, 0, 0.42, 0.26, 0.55); },
  granary: (k) => k.standard(0.8, 0.82, 1.15, 0.34), sawpit: (k) => k.standard(-0.84, 0.86, 1.1, 0.34), delving: (k) => k.standard(-0.84, 0.86, 1.1, 0.34),
  field: (k) => { k.standard(-1.34, 1.34, 1.05, 0.38); k.standard(1.34, -1.34, 1.05, 0.38); }, fishtrap: (k) => k.standard(-0.1, -0.3, 1.5, 0.36, 0.6, -0.4),
  beacon: (k) => { for (const s of [-1, 1]) k.standard(s * 2.28, 2.32, 2.1, 0.62); },
  hall: (k, a, r) => { if (a < 2 && r === 'me') for (const s of [-1, 1]) k.standard(s * 1.6, 1.75, 1.7, 0.5); },
  keep: (k, a, r) => { if (a < 5 && (r === 'me' || r === 'am')) for (const s of 'fr') for (const u of [-1.3, 1.3]) k.drape(s, u, 0.55, 0.42, 0.95); },
  stable: (k, a, r) => { if (a === 5 && r === 'am') k.standard(-1.3, 1.34, 1.4, 0.42); },
  yard: (k, a, r, l) => { if (a > 5 && l === 'ws') k.standard(1.32, 1.34, 1.4, 0.42); }, oil: (k) => k.standard(1.32, 1.34, 1.5, 0.46), silo: (k) => { for (const s of [-1, 1]) k.standard(s * 2.3, 2.32, 1.8, 0.55); },
  abbey: (k, a, r, l) => { if (a === 6 && l !== 'ws') for (const s of [-1, 1]) k.standard(s * 1.3, 1.36, 1.5, 0.42); },
};
