// A small modelling kernel: whole buildings out of code, in the browser, in a millisecond or two each. It stamps faces into flat lists and knows
// nothing of three.js or of buildings. x to the right, y up, z towards whoever looks at the front. Boxes stand on y; x and z are their middle.
// A paint is '#rrggbb' or 'team', and may say what it is made of: '#a5502f/r'.
const MADE = { r: 1, s: 2, b: 3, w: 4, g: 5, '*': 6, t: 7 }; // roof tiles, stone, bricks, planks, glass, light, glass one sees through
const TAU = Math.PI * 2, { cos, sin, hypot, max, min, abs, PI } = Math;
const FONT = { A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100', Q: '010101101111011', R: '110101110101101', S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010', Z: '111001010100111', 0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110', 4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001110', '%': '101001010100101', '-': '000000111000000', '!': '010010010000010', '+': '000010111010000' };
const TURN = { f: 0, r: PI / 2, b: PI, l: -PI / 2 };

export class Kit {
  constructor(team = '#2f5fae') { this.pos = []; this.nor = []; this.col = []; this.team = team; this.A = [1, 0, 0, 0, 1, 0, 0, 0, 1]; this.N = this.A; this.T = [0, 0, 0]; this.pots = new Map(); this.c = [200, 200, 200, 0]; this.pan = []; this.mark = null; this.fumes = []; this.greens = []; }
  get tris() { return this.pos.length / 9; }

  /** Dips the brush. */
  dip(c) { let p = this.pots.get(c); if (!p) { const [h, m] = c.split('/'), v = parseInt((h === 'team' ? this.team : h).slice(1), 16); this.pots.set(c, p = [v >> 16, (v >> 8) & 255, v & 255, (MADE[m] || 0) * 32]); } this.c = p; }
  /** Whatever fn builds, moved, turned and sized. */
  at(x, y, z, fn, { turn = 0, tilt = 0, roll = 0, size = 1 } = {}) {
    const { A, N, T } = this, [sx, sy, sz] = Array.isArray(size) ? size : [size, size, size], a = cos(turn), b = sin(turn), c = cos(tilt), d = sin(tilt), e = cos(roll), f = sin(roll);
    const R = [a * e + b * d * f, -a * f + b * d * e, b * c, c * f, c * e, -d, -b * e + a * d * f, b * f + a * d * e, a * c], mul = (P, Q) => { const o = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o.push(P[i * 3] * Q[j] + P[i * 3 + 1] * Q[j + 3] + P[i * 3 + 2] * Q[j + 6]); return o; };
    this.T = [0, 1, 2].map((i) => T[i] + A[i * 3] * x + A[i * 3 + 1] * y + A[i * 3 + 2] * z); this.A = mul(A, R.map((v, i) => v * [sx, sy, sz][i % 3])); this.N = mul(N, R.map((v, i) => v / [sx, sy, sz][i % 3])); fn(this); this.A = A; this.N = N; this.T = T; return this;
  }
  /** On a wall: x, y, z is a point of it, side is front, right, back or left; inside fn, z comes out of the wall. */
  on(side, x, y, z, fn) { return this.at(x, y, z, fn, { turn: TURN[side] }); }

  vert(p) { const { A, T, pos, mark } = this; for (let i = 0; i < 3; i++) pos.push(A[i * 3] * p[0] + A[i * 3 + 1] * p[1] + A[i * 3 + 2] * p[2] + T[i]); if (mark) this.pan.push(...mark(p)); else this.pan.push(0, 0, 0, 0); }
  /** Smoke comes out here: a point, and how much. */
  fume(x, y, z, s = 1) { const { A, T } = this; this.fumes.push([...[0, 1, 2].map((i) => +(A[i * 3] * x + A[i * 3 + 1] * y + A[i * 3 + 2] * z + T[i]).toFixed(3)), s]); return this; }
  /** Something that grows here: only written down, because leaves are pictures on cards and made later (view/leaves.js). */
  plant(kind, x, y, z, ...how) { const { A, T } = this; this.greens.push([kind, ...[0, 1, 2].map((i) => +(A[i * 3] * x + A[i * 3 + 1] * y + A[i * 3 + 2] * z + T[i]).toFixed(3)), +hypot(A[1], A[4], A[7]).toFixed(3), ...how]); return this; }
  /** One triangle; n = its three normals where it is part of something round. */
  tri(a, b, c, n = null) {
    const { pos, nor, col, N } = this, k = pos.length; this.vert(a); this.vert(b); this.vert(c); const u = [0, 1, 2].map((i) => pos[k + 3 + i] - pos[k + i]), v = [0, 1, 2].map((i) => pos[k + 6 + i] - pos[k + i]), g = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = hypot(...g); if (l < 1e-9) { pos.length = k; this.pan.length = k / 3 * 4; return; }
    if (n) { const w = n.map((q) => { const o = [0, 1, 2].map((i) => N[i * 3] * q[0] + N[i * 3 + 1] * q[1] + N[i * 3 + 2] * q[2]), h = hypot(...o) || 1; return o.map((t) => t / h); }); if (w[0][0] * g[0] + w[0][1] * g[1] + w[0][2] * g[2] < 0) { for (let i = 0; i < 3; i++) { const t = pos[k + 3 + i]; pos[k + 3 + i] = pos[k + 6 + i]; pos[k + 6 + i] = t; } nor.push(...w[0], ...w[2], ...w[1]); } else nor.push(...w[0], ...w[1], ...w[2]); } else for (let i = 0; i < 3; i++) nor.push(g[0] / l, g[1] / l, g[2] / l);
    for (let i = 0; i < 3; i++) col.push(...this.c);
  }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
  /** Skins a pile of rings of equal length; closed below and above unless a ring is only a line or a point. */
  loft(c, rings, shut = true) {
    this.dip(c); const from = this.pos.length, n = rings[0].length; for (let r = 0; r + 1 < rings.length; r++) for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.quad(rings[r][j], rings[r][i], rings[r + 1][i], rings[r + 1][j]); }
    if (shut) { const cap = (R, up) => { for (let i = 1; i + 1 < n; i++) up ? this.tri(R[0], R[i + 1], R[i]) : this.tri(R[0], R[i], R[i + 1]); }; cap(rings[0], false); cap(rings[rings.length - 1], true); }
    return this.outward(from);
  }
  /** Turns the faces built since then to the outside, whichever way round their rings were given. */
  outward(from) {
    const { pos, nor, pan } = this, n = pos.length, c = [0, 0, 0]; if (n === from) return this; for (let i = from; i < n; i++) c[i % 3] += pos[i]; for (let i = 0; i < 3; i++) c[i] /= (n - from) / 3; let v = 0;
    for (let t = from; t < n; t += 9) { const a = [0, 1, 2].map((i) => pos[t + i]), e = [0, 1, 2].map((i) => pos[t + 3 + i] - a[i]), f = [0, 1, 2].map((i) => pos[t + 6 + i] - a[i]); v += (a[0] - c[0]) * (e[1] * f[2] - e[2] * f[1]) + (a[1] - c[1]) * (e[2] * f[0] - e[0] * f[2]) + (a[2] - c[2]) * (e[0] * f[1] - e[1] * f[0]); } if (v >= 0) return this;
    const swap = (l, i, j, m) => { for (let q = 0; q < m; q++) { const x = l[i + q]; l[i + q] = l[j + q]; l[j + q] = x; } }; for (let t = from; t < n; t += 9) { swap(pos, t + 3, t + 6, 3); swap(nor, t + 3, t + 6, 3); swap(pan, t / 3 * 4 + 4, t / 3 * 4 + 8, 4); } for (let i = from; i < n; i++) nor[i] = -nor[i]; return this;
  }
  box(c, x, y, z, w, h, d) { return this.taper(c, x, y, z, w, h, d, w, d); }
  /** A box that gets narrower, or wider, towards the top. */
  taper(c, x, y, z, w, h, d, w2, d2) { const R = (a, b, v) => [[x - a / 2, v, z + b / 2], [x + a / 2, v, z + b / 2], [x + a / 2, v, z - b / 2], [x - a / 2, v, z - b / 2]]; return this.loft(c, [R(w, d, y), R(w2, d2, y + h)]); }
  /** A box with its upright edges cut off. */
  cut(c, x, y, z, w, d, q, steps) { const R = ([v, g]) => { const a = w / 2 - g, b = d / 2 - g, t = min(q, a, b); return [[x - a, v, z + b - t], [x - a + t, v, z + b], [x + a - t, v, z + b], [x + a, v, z + b - t], [x + a, v, z - b + t], [x + a - t, v, z - b], [x - a + t, v, z - b], [x - a, v, z - b + t]].map(([X, V, Z]) => [X, y + V, Z]); }; return this.loft(c, steps.map(R)); }
  /** Something turned on a lathe: profile = [[radius, height], …] from below. round = false leaves the edges sharp. */
  lathe(c, x, y, z, prof, n = 14, round = true) {
    this.dip(c); const P = (i, [r, h]) => [x + r * cos(i / n * TAU), y + h, z + r * sin(i / n * TAU)];
    for (let s = 0; s + 1 < prof.length; s++) { const p = prof[s], q = prof[s + 1], dr = q[0] - p[0], dh = q[1] - p[1], l = hypot(dr, dh) || 1, no = (i) => [cos(i / n * TAU) * dh / l, -dr / l, sin(i / n * TAU) * dh / l], flat = abs(dh) < 1e-6; for (let i = 0; i < n; i++) { const a = P(i, p), b = P(i + 1, p), e = P(i + 1, q), f = P(i, q); if (!round || flat) { this.tri(b, a, f); this.tri(b, f, e); } else { const u = no(i), v = no(i + 1); this.tri(b, a, f, [v, u, u]); this.tri(b, f, e, [v, u, v]); } } }
    for (const [e, up] of [[prof[0], false], [prof[prof.length - 1], true]]) if (e[0] > 1e-4) for (let i = 1; i + 1 < n; i++) up ? this.tri(P(0, e), P(i + 1, e), P(i, e)) : this.tri(P(0, e), P(i, e), P(i + 1, e));
    return this;
  }
  cyl(c, x, y, z, r, h, r2 = r, n = 14) { return this.lathe(c, x, y, z, [[r, 0], [r2, h]], n, n > 7); }
  cone(c, x, y, z, r, h, n = 14) { return this.lathe(c, x, y, z, [[r, 0], [0, h]], n, n > 7); }
  dome(c, x, y, z, r, h = r, n = 16) { return this.lathe(c, x, y, z, [0, 1, 2, 3, 4, 5].map((i) => { const a = i / 5 * PI / 2; return [i === 5 ? 0 : r * cos(a), h * sin(a)]; }), n); }
  /** A dome with a waist and a point. */
  onion(c, x, y, z, r, h = r * 1.7, n = 16) { return this.lathe(c, x, y, z, [[0.82, 0], [0.98, 0.14], [1, 0.27], [0.88, 0.45], [0.6, 0.63], [0.28, 0.79], [0.09, 0.9], [0, 1]].map(([a, b]) => [a * r, b * h]), n); }
  ball(c, x, y, z, r, n = 10, h = r) { return this.lathe(c, x, y - h, z, [0, 1, 2, 3, 4, 5, 6].map((i) => { const a = i / 6 * PI; return [i % 6 ? r * sin(a) : 0, h - h * cos(a)]; }), n); }
  /** A rough lump: leaves, rocks, heaps. */
  lump(c, x, y, z, r, h = r, seed = 1, n = 7) { const v = (i, j) => { const q = sin(i * 12.9 + j * 78.2 + seed * 37.7) * 43758.5; return 0.8 + (q - Math.floor(q)) * 0.38; }, R = [[0.72, 0], [1, 0.35], [0.8, 0.75], [0.3, 1]].map(([a, b], j) => Array.from({ length: n }, (_, i) => { const t = -(i + j * 0.5) / n * TAU, k = a * r * v(i, j); return [x + cos(t) * k, y + b * h * (j ? v(j, i) : 1), z + sin(t) * k]; })); return this.loft(c, R); }
  /** A stick from one point to another. */
  beam(c, a, b, r, r2 = r, n = 5) {
    this.dip(c); const d = [0, 1, 2].map((i) => b[i] - a[i]), l = hypot(...d) || 1, w = d.map((v) => v / l), s = abs(w[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], u0 = cr(s, w), ul = hypot(...u0), u = u0.map((v) => v / ul), v = cr(w, u), R = (p, q) => Array.from({ length: n }, (_, i) => { const t = -(i + 0.5) / n * TAU; return [0, 1, 2].map((j) => p[j] + (u[j] * cos(t) + v[j] * sin(t)) * q); });
    return this.loft(c, [R(a, r), R(b, r2)]);
  }
  /** A pipe through several points. */
  pipe(c, pts, r, n = 7) { for (let i = 0; i + 1 < pts.length; i++) { this.beam(c, pts[i], pts[i + 1], r, r, n); if (i) this.ball(c, ...pts[i], r * 1.08, 7); } return this; }
  /** A ring. lie = flat on the ground, or standing with its face to the front. */
  ring(c, x, y, z, R, r, lie = false, n = 22, m = 8, part = 1) {
    this.dip(c); const P = (i, j) => { const a = i / n * TAU * part, b = j / m * TAU, q = R + r * cos(b), o = r * sin(b); return lie ? [[x + q * cos(a), y + o, z + q * sin(a)], [cos(a) * cos(b), sin(b), sin(a) * cos(b)]] : [[x + q * cos(a), y + q * sin(a), z + o], [cos(a) * cos(b), sin(a) * cos(b), sin(b)]]; };
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = P(i, j), b = P(i + 1, j), d = P(i + 1, j + 1), e = P(i, j + 1); this.tri(a[0], b[0], d[0], [a[1], b[1], d[1]]); this.tri(a[0], d[0], e[0], [a[1], d[1], e[1]]); } return this;
  }
  /** A flat shape on a wall, or standing by itself: pts = [[right, up], …], bulging outwards. */
  plate(c, x, y, z, pts, thick = 0.03, side = 'f') { return this.on(side, x, y, z, () => this.loft(c, [pts.map(([u, v]) => [u, v, 0]), pts.map(([u, v]) => [u, v, thick])].map((r) => r.slice()))); }
  /** A hole in a wall, painted on: square, round or pointed above. */
  door(c, x, y, z, w, h, side = 'f', top = 'square', thick = 0.03) { const a = w / 2, r = top === 'square' ? null : top === 'round' ? [30, 60, 90, 120, 150].map((t) => [a * cos(t * PI / 180), h - a + a * sin(t * PI / 180)]) : [[a * 0.82, h - a * 0.55], [a * 0.45, h - a * 0.2], [0, h + a * 0.15], [-a * 0.45, h - a * 0.2], [-a * 0.82, h - a * 0.55]]; return this.plate(c, x, y, z, r ? [[-a, 0], [a, 0], [a, h - a], ...r, [-a, h - a]] : [[-a, 0], [a, 0], [a, h], [-a, h]], thick, side); }
  /** Rows of windows on all four sides of a block that is w wide and d deep. nx on the front, nz on the sides, ny rows. */
  windows(c, x, y, z, w, h, d, nx, ny, nz = nx, { gw = 0.14, gh = 0.2, frame = null, top = 'square', sides = 'frbl' } = {}) {
    for (const s of sides) { const front = s === 'f' || s === 'b', n = front ? nx : nz, L = front ? w : d, o = (front ? d : w) / 2; for (let i = 0; i < n; i++) for (let j = 0; j < ny; j++) { const u = (i + 0.5 - n / 2) * L / n, v = y + (j + 0.5) * h / ny - gh / 2, [X, Z] = s === 'f' ? [x + u, z + o] : s === 'b' ? [x - u, z - o] : s === 'r' ? [x + o, z - u] : [x - o, z + u]; if (frame) this.door(frame, X, v - 0.025, Z, gw + 0.06, gh + 0.055, s, top, 0.02); this.door(c, X, v, Z, gw, gh, s, top, frame ? 0.03 : 0.018); } } return this;
  }
  /** Block letters on a wall, from the middle. */
  text(c, x, y, z, str, size, side = 'f', thick = 0.03) { return this.on(side, x, y, z, () => { const u = size / 5; let X = -(str.length * 4 - 1) * u / 2; for (const ch of str) { const g = FONT[ch]; if (g) for (let r = 0; r < 5; r++) for (let q = 0; q < 3; q++) if (g[r * 3 + q] === '1') { let e = q; while (e < 2 && g[r * 3 + e + 1] === '1') e++; this.box(c, X + ((q + e) / 2 + 0.5) * u, (4 - r) * u, thick / 2, (e - q + 1) * u, u, thick); q = e; } X += 4 * u; } }); }

  // ── roofs ──
  /** Two slopes; the ridge runs along x or z. end = what the wall under it is made of. */
  gable(c, x, y, z, w, h, d, { ridge = 'x', over = 0.1, end = null, thick = 0.06 } = {}) {
    const go = () => { const L = (ridge === 'x' ? w : d) / 2, W = (ridge === 'x' ? d : w) / 2, a = W + over, s = h / W, y0 = -over * s, t = thick * 1.25, S = (v) => [[v, y0, a], [v, h, 0], [v, y0, -a], [v, y0 - t, -a], [v, h - t, 0], [v, y0 - t, a]]; this.dip(c); const p = S(-L - over), q = S(L + over); for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; this.quad(p[i], q[i], q[j], p[j]); } for (const [r, o] of [[p, 1], [q, 0]]) { const f = (A, B, C, D) => (o ? this.quad(A, B, C, D) : this.quad(D, C, B, A)); f(r[0], r[1], r[4], r[5]); f(r[1], r[2], r[3], r[4]); } if (end) { this.dip(end); const k = 0.99; for (const [v, o] of [[-L * k, 1], [L * k, 0]]) { const A = [v, -t, W], B = [v, h - t, 0], C = [v, -t, -W]; o ? this.tri(A, B, C) : this.tri(C, B, A); } } };
    return this.at(x, y, z, go, { turn: ridge === 'x' ? 0 : PI / 2 });
  }
  /** Four slopes that meet in a ridge of length r along the longer side, or in a point. */
  hip(c, x, y, z, w, h, d, r = 0, over = 0.1) { const W = w / 2 + over, D = d / 2 + over, t = 0.05, R = (a, b, v) => [[x - a, v, z + b], [x + a, v, z + b], [x + a, v, z - b], [x - a, v, z - b]], e = r / 2; return this.loft(c, [R(W, D, y - t), R(W, D, y), w >= d ? R(e, 0, y + h) : R(0, e, y + h)]); }
  /** The same with a swing in it and its corners drawn up. */
  swing(c, x, y, z, w, h, d, r = 0, { over = 0.22, lift = 0.16 } = {}) {
    const n = 4, R = (a, b, v, l) => { const o = []; for (const [p, q] of [[[-1, 1], [1, 1]], [[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]]]) for (let i = 0; i < n; i++) { const t = i / n, m = abs(t - 0.5) * 2; o.push([x + (p[0] + (q[0] - p[0]) * t) * a, y + v + l * m ** 3, z + (p[1] + (q[1] - p[1]) * t) * b]); } return o; }, W = w / 2 + over, D = d / 2 + over, e = r / 2, long = w >= d;
    return this.loft(c, [R(W * 0.97, D * 0.97, -0.06, lift), R(W, D, 0, lift), R(W * 0.72 + (long ? e * 0.28 : 0), D * 0.68 + (long ? 0 : e * 0.28), h * 0.24, lift * 0.25), R(W * 0.4 + (long ? e * 0.6 : 0), D * 0.34 + (long ? 0 : e * 0.6), h * 0.58, 0), long ? R(max(e, 0.04), 0.03, h, 0) : R(0.03, max(e, 0.04), h, 0)]);
  }
  /** One slope, falling towards the front. */
  shed(c, x, y, z, w, h, d, over = 0.08) { const a = w / 2 + over, b = d / 2 + over, t = 0.05, F = (v) => [[x - a, y + v, z + b], [x + a, y + v, z + b], [x + a, y + h + v, z - b], [x - a, y + h + v, z - b]]; return this.loft(c, [F(-t), F(0)]); }
  /** Half a barrel lying along x or z. */
  vault(c, x, y, z, w, h, d, ridge = 'x', n = 10) { return this.at(x, y, z, () => { const L = (ridge === 'x' ? w : d) / 2, W = (ridge === 'x' ? d : w) / 2, P = (i, v) => [v, h * sin(i / n * PI), W * cos(i / n * PI)], no = (i) => [0, sin(i / n * PI) / h, cos(i / n * PI) / W]; this.dip(c); for (let i = 0; i < n; i++) { this.tri(P(i, -L), P(i, L), P(i + 1, L), [no(i), no(i), no(i + 1)]); this.tri(P(i, -L), P(i + 1, L), P(i + 1, -L), [no(i), no(i + 1), no(i + 1)]); this.tri([-L, 0, 0], P(i, -L), P(i + 1, -L)); this.tri([L, 0, 0], P(i + 1, L), P(i, L)); } }, { turn: ridge === 'x' ? 0 : PI / 2 }); }
  /** Teeth, as on a factory: glass to the front, slopes behind. */
  saw(c, glass, x, y, z, w, h, d, n) { const q = d / n; for (let i = 0; i < n; i++) { const z1 = z + d / 2 - i * q, z0 = z1 - q, X = w / 2; this.dip(glass); this.quad([x - X, y, z1], [x + X, y, z1], [x + X, y + h, z1 - q * 0.12], [x - X, y + h, z1 - q * 0.12]); this.dip(c); this.quad([x - X, y + h, z1 - q * 0.12], [x + X, y + h, z1 - q * 0.12], [x + X, y, z0], [x - X, y, z0]); this.tri([x + X, y, z1], [x + X, y, z0], [x + X, y + h, z1 - q * 0.12]); this.tri([x - X, y, z0], [x - X, y, z1], [x - X, y + h, z1 - q * 0.12]); } return this; }
  /** A low wall round a flat roof; teeth = the size of its battlements. */
  rim(c, x, y, z, w, d, h = 0.1, t = 0.08, teeth = 0) { for (const s of [-1, 1]) { this.box(c, x, y, z + s * (d - t) / 2, w, h, t); this.box(c, x + s * (w - t) / 2, y, z, t, h, d - 2 * t); } if (teeth) { const row = (L, f) => { const n = max(2, Math.round(L / teeth / 2 + 0.5)); for (let i = 0; i < n; i++) f((i / (n - 1) - 0.5) * (L - teeth)); }; for (const s of [-1, 1]) { row(w, (u) => this.box(c, x + u, y + h, z + s * (d - t) / 2, teeth, teeth * 0.9, t)); row(d, (u) => this.box(c, x + s * (w - t) / 2, y + h, z + u, t, teeth * 0.9, teeth)); } } return this; }
  /** Steps up to the front of something. */
  stairs(c, x, y, z, w, h, d, n = 6, side = 'f') { return this.on(side, x, y, z, () => { for (let i = 0; i < n; i++) this.box(c, 0, 0, d * (1 - (i + 0.5) / n), w, h * (i + 1) / n, d / n); }); }

  /** What was built, ready for the graphics card: { solid, clear } with pos (3 a corner), nor (4) and col (4: red, green, blue, 32 × what it is made of). */
  done() {
    const n = this.tris, { pos, nor, col, pan } = this, part = (want) => { let k = 0; for (let t = 0; t < n; t++) if ((col[t * 12 + 3] >= 224) === want) k++; if (!k) return null; const o = { pos: new Float32Array(k * 9), nor: new Int8Array(k * 12), col: new Uint8Array(k * 12), pan: new Uint8Array(k * 12), tris: k }; let q = 0; for (let t = 0; t < n; t++) { if ((col[t * 12 + 3] >= 224) !== want) continue; for (let i = 0; i < 9; i++) o.pos[q * 9 + i] = pos[t * 9 + i]; for (let c = 0; c < 3; c++) for (let i = 0; i < 3; i++) o.nor[q * 12 + c * 4 + i] = Math.round(nor[t * 9 + c * 3 + i] * 127); for (let i = 0; i < 12; i++) { o.col[q * 12 + i] = col[t * 12 + i]; o.pan[q * 12 + i] = pan[t * 12 + i]; } q++; } return o; };
    return { solid: part(false), clear: part(true), tris: n, fumes: this.fumes, green: this.greens };
  }
}
