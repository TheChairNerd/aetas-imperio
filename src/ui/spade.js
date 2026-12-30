// Heights by hand, for the map editor: raise, lower, level, smooth and cliffs, with a round or a square brush. The land counts its height in steps (sim/map.js); while
// a stroke lasts it is kept with fractions, so that a brush that is held moves the ground softly. The first touch turns the natural roll of the ground into steps as well:
// then it can be lowered everywhere, and a level place is truly level.
import { T, TOP, TERRACE, heights, rolling } from '../sim/map.js';

const STEP = 0.45, STEEP = 4, SEEN = 0.62 /* how much of a height one sees */, TOO_STEEP = 1.12 /* more than this from one tile to the next: bare rock */;
export const LOWLAND = [T.RIVER, T.LAKE, T.DEEP, T.FORD, T.REEDS, T.MARSH];
const low = (t) => LOWLAND.includes(t), soft = (q) => { const t = Math.min(1, Math.max(0, (1 - q) / 0.75)); return t * t * (3 - 2 * t); };

/** S: { N, seed, terrain, nodeK, lift, even, height }; ease(x, y): how much of the natural roll shows there (it lies down towards the water). */
export function createSpade(S, ease = () => 1) {
  const { N } = S; let F = Float32Array.from(S.lift); const grown = (k) => (S.even[k] ? 0 : rolling(k % N + 0.5, (k / N | 0) + 0.5, S.seed) * ease(k % N + 0.5, (k / N | 0) + 0.5) / STEP);
  const in2 = (v) => (v < 0 ? 0 : v > N - 1 ? N - 1 : v), tall = (k) => F[k] + grown(k), box = () => [N, N, -1, -1], grow = (b, x, y) => { if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; };
  const rim = (L, k) => { const x = k % N, h = L[k] - STEEP; return (x > 0 && L[k - 1] <= h) || (x < N - 1 && L[k + 1] <= h) || (k >= N && L[k - N] <= h) || (k < N * N - N && L[k + N] <= h); };
  const jag = (L, k) => { const x = k % N, y = (k / N) | 0; let a = 99, b = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const v = L[in2(y + j) * N + in2(x + i)]; if (v < a) a = v; if (v > b) b = v; } return b - a; };
  /** How much the ground falls across a tile, as one sees it. */
  const falls = (x, y) => { const u = S.height.up, W = N + 1, k = y * W + x, a = u[k], b = u[k + 1], c = u[k + W], d = u[k + W + 1]; return Math.hypot((b + d - a - c) / 2, (c + d - a - b) / 2) * SEEN; };
  const rebuild = (b) => heights(N, S.terrain, S.seed, S.lift, S.even, S.height, Math.max(0, b[0] - 4), Math.max(0, b[1] - 4), Math.min(N, b[2] + 5), Math.min(N, b[3] + 5));
  /** The heights in this box have changed: the ground follows, the rims of cliffs turn to rock, and rock that keeps nothing apart any more turns to grass. was: the steps before; sharp: every high rim is a cliff. */
  function settle(b, was, sharp) {
    rebuild(b); let turned = false; const x0 = Math.max(0, b[0] - 3), x1 = Math.min(N - 1, b[2] + 3), y0 = Math.max(0, b[1] - 3), y1 = Math.min(N - 1, b[3] + 3), steep = [];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const k = y * N + x, t = S.terrain[k]; if (low(t)) continue; const now = rim(S.lift, k);
      if (t === T.ROCK) { if (!now && (rim(was, k) || jag(was, k) >= STEEP) && (sharp || jag(S.lift, k) < STEEP)) { S.terrain[k] = T.GRASS; turned = true; grow(b, x, y); } }
      else if ((sharp && now) || falls(x, y) > TOO_STEEP) steep.push(k);
    }
    for (const k of steep) { S.terrain[k] = T.ROCK; S.nodeK[k] = 0; turned = true; grow(b, k % N, (k / N) | 0); }
    if (turned) rebuild(b); return b;
  }
  return {
    /** A new stroke, or the land was set back: begins again with what is there. */
    lay() { F = Float32Array.from(S.lift); }, tall: (x, y) => tall(in2(Math.floor(y)) * N + in2(Math.floor(x))),
    /**
     * One touch of the brush. kind: raise, lower, level, smooth, cliff; px, py: its middle; r: half its width; much: how many steps, or for smooth how much of the way;
     * want: the height for level and cliff. Gives back the box of tiles that changed, or null.
     */
    dab(kind, px, py, r, square, much = 1, want = 0) {
      const list = [], b = box(), hard = kind === 'level' || kind === 'cliff';
      for (let y = Math.max(0, Math.floor(py - r)); y <= Math.min(N - 1, Math.floor(py + r)); y++) for (let x = Math.max(0, Math.floor(px - r)); x <= Math.min(N - 1, Math.floor(px + r)); x++) {
        const k = y * N + x; if (low(S.terrain[k])) continue; const dx = Math.abs(x + 0.5 - px), dy = Math.abs(y + 0.5 - py), d = square ? Math.max(dx, dy) : Math.hypot(dx, dy); if (d > r) continue;
        const w = hard ? 1 : soft(d / r), h = tall(k); let to = h; if (w < 0.03) continue;
        if (kind === 'raise') to = h + much * w; else if (kind === 'lower') to = h - much * w; else if (kind === 'level') to = want; else if (kind === 'cliff') to = Math.max(h, want);
        else { let s = 0, c = 0; const R = r > 4 ? 2 : 1; for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const n = in2(y + j) * N + in2(x + i); if (low(S.terrain[n])) continue; s += tall(n); c++; } to = h + (s / c - h) * Math.min(1, much * w); }
        list.push(k, Math.min(TOP, Math.max(0, to)));
      }
      if (!list.length) return null; const was = S.lift.slice(); for (let i = 0; i < list.length; i += 2) { const k = list[i], v = list[i + 1], n = Math.round(v); F[k] = v; if (n !== S.lift[k] || !S.even[k]) { S.lift[k] = n; S.even[k] = 1; grow(b, k % N, (k / N) | 0); } }
      return b[2] < 0 ? null : settle(b, was, kind === 'cliff');
    },
    /** Water and marsh were painted here: they lie low, and high banks beside them turn to rock. */
    sink(x0, y0, x1, y1) { const b = box(), was = S.lift.slice(); for (let y = Math.max(0, y0); y <= Math.min(N - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(N - 1, x1); x++) { const k = y * N + x; if (low(S.terrain[k]) && S.lift[k]) { S.lift[k] = 0; F[k] = 0; grow(b, x, y); } } return b[2] < 0 ? null : settle(b, was, false); },
    /** How high a cliff is that is set down here: so many storeys above the ground it begins on. */
    storey: (x, y, high) => { const h = tall(in2(Math.floor(y)) * N + in2(Math.floor(x))); return Math.min(TOP, Math.round(h) + high * TERRACE); },
  };
}
