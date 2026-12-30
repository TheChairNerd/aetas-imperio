// Paints the lands of the campaign by hand, so to speak: seas, bogs, woods and roads with rough edges, always the same.
import { T, abyss, K, TERRACE, saveLand } from '../sim/map.js';
import { noise, makeRng } from '../sim/rng.js';
import { BUILDINGS, UNITS } from '../sim/data.js';
export { T, K };

/** A brush for a land of N × N tiles. Everything answers with the brush itself. */
export function paint(N, seed = 1, base = T.GRASS) {
  const terrain = new Uint8Array(N * N).fill(base), nodeK = new Uint8Array(N * N), lift = new Uint8Array(N * N), placed = [], rng = makeRng(seed), ok = (x, y) => x >= 0 && y >= 0 && x < N && y < N;
  const rough = (x, y, k = 0.16) => noise(x * k, y * k, seed + 7) - 0.5 + (noise(x * k * 2.7, y * k * 2.7, seed + 8) - 0.5) * 0.5, dry = (t) => t === T.GRASS || t === T.MEADOW || t === T.SAND, spot = (x, y, rx, ry, f, edge = 0.55) => { for (let j = Math.max(0, y - ry * 1.6 | 0); j <= Math.min(N - 1, y + ry * 1.6); j++) for (let i = Math.max(0, x - rx * 1.6 | 0); i <= Math.min(N - 1, x + rx * 1.6); i++) { const a = (i + 0.5 - x) / rx, b = (j + 0.5 - y) / ry, d = Math.sqrt(a * a + b * b) + rough(i, j) * edge; if (d < 1) f(j * N + i, d, i, j); } };
  const at = (p, q, u) => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u];
  /** Whoever was put into a wall, a tree or the water steps aside to the nearest free ground. */
  const settle = () => { const full = new Uint8Array(N * N); for (const e of placed) { const d = BUILDINGS[e.t]; if (d && !d.flat) for (let j = 0; j < d.size; j++) for (let i = 0; i < d.size; i++) full[(e.y + j) * N + e.x + i] = 1; } const open = (k) => !full[k] && !nodeK[k] && ![T.RIVER, T.LAKE, T.ROCK].includes(terrain[k]), size = new Int32Array(N * N); /* a yard with no way out is no place to stand */ for (let s = 0; s < N * N; s++) { if (size[s] || !open(s)) continue; const q = [s]; size[s] = 1; for (let i = 0; i < q.length; i++) { const x = q[i] % N; for (const m of [x ? q[i] - 1 : -1, x < N - 1 ? q[i] + 1 : -1, q[i] - N, q[i] + N]) if (m >= 0 && m < N * N && !size[m] && open(m)) { size[m] = 1; q.push(m); } } for (const k of q) size[k] = q.length; } const free = (x, y) => ok(x, y) && size[y * N + x] > 60; for (const e of placed) { if (!UNITS[e.t] || UNITS[e.t].sea || UNITS[e.t].air || free(e.x | 0, e.y | 0)) continue; search: for (let r = 1; r < 9; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.max(Math.abs(i), Math.abs(j)) === r && free((e.x | 0) + i, (e.y | 0) + j)) { e.x = (e.x | 0) + i + 0.5; e.y = (e.y | 0) + j + 0.5; break search; } } };
  const b = {
    N, terrain, nodeK, placed,
    /** A patch of one kind of ground. */
    blob(x, y, rx, ry, t, edge) { spot(x, y, rx, ry, (k) => { terrain[k] = t; if (!dry(t)) nodeK[k] = 0; }, edge); return b; },
    /** A way, a river or a dyke along some points, w tiles to each side. wavy: how far it swings. */
    line(points, w, t, wavy = 0.8, only = null) { for (let i = 1; i < points.length; i++) { const n = Math.ceil(Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]) * 2); for (let u = 0; u <= n; u++) { const [x0, y0] = at(points[i - 1], points[i], u / n), x = x0 + rough(x0 + 40, y0) * wavy * 3, y = y0 + rough(x0, y0 + 40) * wavy * 3; for (let j = Math.floor(y - w); j <= y + w; j++) for (let q = Math.floor(x - w); q <= x + w; q++) if (ok(q, j) && (q + 0.5 - x) ** 2 + (j + 0.5 - y) ** 2 <= (w + 0.35) ** 2) { const k = j * N + q; if (only != null && terrain[k] !== only) continue; terrain[k] = t; nodeK[k] = 0; } } } return b; },
    /** Trees in a patch; thick: 0 to 1. */
    wood(x, y, rx, ry, thick = 0.8) { spot(x, y, rx, ry, (k, d, i, j) => { if (dry(terrain[k]) && noise(i * 0.5, j * 0.5, seed + 3) * 0.55 + rng.float() * 0.45 < thick * (1.25 - d * 0.5)) nodeK[k] = K.TREE; }); return b; },
    /** Goods close together: K.BERRY, K.STONE, K.SILVER. */
    heap(kind, x, y, n) { let left = n; for (let r = 0; r < 6 && left; r++) for (let j = -r; j <= r && left; j++) for (let i = -r; i <= r && left; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r || (kind === K.BERRY && (i + j) & 1)) continue; const k = (y + j) * N + x + i; if (!ok(x + i, y + j) || !dry(terrain[k]) || nodeK[k]) continue; nodeK[k] = kind; left--; } return b; },
    fish(x, y, n, r = 6) { for (let t = 0, m = 0; t < 200 && m < n; t++) { const i = x - r + rng.int(r * 2 + 1), j = y - r + rng.int(r * 2 + 1), k = j * N + i; if (ok(i, j) && (abyss(terrain[k]) || terrain[k] === T.RIVER) && !nodeK[k]) { nodeK[k] = K.FISH; m++; } } return b; },
    /** High ground with cliffs around it; ways up have to be drawn with ramp. */
    high(x, y, rx, ry, steep = true) { const now = new Uint8Array(N * N); spot(x, y, rx, ry, (k) => { lift[k] = TERRACE; now[k] = 1; }); if (steep) for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const k = j * N + i; if (now[k] && !(lift[k - 1] && lift[k + 1] && lift[k - N] && lift[k + N])) { terrain[k] = T.ROCK; nodeK[k] = 0; } } return b; },
    ramp(x, y, r) { spot(x, y, r, r, (k) => { if (terrain[k] === T.ROCK) terrain[k] = T.GRASS; nodeK[k] = 0; }, 0.1); return b; },
    clear(x, y, r) { spot(x, y, r, r, (k) => { nodeK[k] = 0; }, 0.2); return b; }, level(x, y, r) { spot(x, y, r, r, (k) => { nodeK[k] = 0; if (!dry(terrain[k])) terrain[k] = T.GRASS; }, 0.1); return b; },
    /** Woods along the edge of the land, so that nobody sees where the world ends. */
    rim(w = 5, thick = 0.9) { for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const d = Math.min(i, j, N - 1 - i, N - 1 - j) + rough(i, j, 0.2) * w * 1.2, k = j * N + i; if (d < w * 0.8 && dry(terrain[k]) && rng.float() < thick) nodeK[k] = K.TREE; } return b; },
    /** Something that stands or lives there from the beginning. p: player, −1 = wild. */
    put(t, p, x, y, g) { placed.push({ t, p, x, y, ...(g ? { g } : {}) }); return b; }, some(t, p, n, x, y, g, gap2 = 0.9) { const w = Math.ceil(Math.sqrt(n * 1.6)); for (let i = 0; i < n; i++) placed.push({ t, p, x: x + (i % w - (w - 1) / 2) * gap2, y: y + ((i / w | 0) - 0.5) * gap2, ...(g ? { g } : {}) }); return b; },
    deck(name, x, y) { placed.push({ t: 'x.' + name, p: -1, x, y }); return b; }, row(t, p, x0, y0, x1, y1, g) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); let px = null; for (let i = 0; i <= n; i++) { const x = Math.round(x0 + (x1 - x0) * i / (n || 1)), y = Math.round(y0 + (y1 - y0) * i / (n || 1)); if (px && px[0] !== x && px[1] !== y) placed.push({ t, p, x, y: px[1], ...(g ? { g } : {}) }); placed.push({ t, p, x, y, ...(g ? { g } : {}) }); px = [x, y]; } return b; },
    tiles(f) { const out = []; for (let k = 0; k < N * N; k++) if (f(k % N, k / N | 0, terrain[k])) out.push(k); return out; },
    /** The finished land, in the form the map editor keeps its lands in. */
    land(name, starts, air = '') { settle(); return saveLand({ N, name, seed, terrain, nodeK, starts: starts.map(([x, y]) => ({ x, y })), lift, air, placed, bare: true }); },
  }; return b;
}
