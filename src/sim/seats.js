// Who begins where. Allies next to each other and well away from the others, or everybody anywhere. Same input, same places, on every device.
import { makeRng } from './rng.js';

const h = 0.8660254, d = 0.7071068, a = 0.9238795, b = 0.3826834;
const RING = {
  1: [[-1, 0]], 2: [[-1, 0], [1, 0]], 3: [[1, 0], [-0.5, h], [-0.5, -h]], 4: [[-d, -d], [d, d], [-d, d], [d, -d]],
  5: [[1, 0], [0.309017, 0.9510565], [-0.809017, 0.5877853], [-0.809017, -0.5877853], [0.309017, -0.9510565]],
  6: [[-1, 0], [1, 0], [-0.5, -h], [0.5, h], [-0.5, h], [0.5, -h]], 8: [[-a, -b], [a, b], [-b, -a], [b, a], [-a, b], [a, -b], [-b, a], [b, -a]],
};
/** So many can play one match. */
export const MOST = 16;
/** Every whole degree of a circle, counted from the right; made by turning one step at a time, because sine and cosine differ a little between browsers. */
const DIR = (() => { const c = 0.9998476951563913, s = 0.01745240643728351, l = []; let x = 1, y = 0; for (let i = 0; i < 360; i++) { l.push([x, y]); const u = x * c - y * s, v = x * s + y * c, q = Math.sqrt(u * u + v * v); x = u / q; y = v / q; } return l; })();
const deg = (v) => DIR[((Math.round(v) % 360) + 360) % 360], shuffle = (l, rng) => { for (let i = l.length - 1; i > 0; i--) { const j = rng.int(i + 1); [l[i], l[j]] = [l[j], l[i]]; } return l; }, ROOM = 34;      // two homes of one side are that many tiles apart, where the land is big enough

/** More than eight homes need a longer way round than a circle gives them: a square with round corners, x⁴ + y⁴ = 1. How far a point lies out on it: */
export const bulge = (x, y) => Math.sqrt(Math.sqrt(x * x * x * x + y * y * y * y));
const swell = ([x, y]) => { const q = bulge(x, y); return [x / q, y / q]; }, crowd = new Map();
/** Nine to sixteen homes, evenly round, none in the middle of a side where a river may run; whoever comes next in the list lives far across. */
const manyRing = (n) => { if (!crowd.has(n)) { const from = n % 4 === 0 ? 180 / n : n % 2 ? 90 / n : 0; let s = n >> 1; const common = (a, b) => (b ? common(b, a % b) : a); while (common(s, n) > 1) s--; crowd.set(n, Array.from({ length: n }, (_, i) => swell(deg(from + (i * s % n) * 360 / n)))); } return crowd.get(n); };

/** Dice for the places alone, so that the land itself stays the same. Seeds that follow each other give quite different throws. */
const dice = (seed) => { let z = seed ^ 0x3c6ef372; z = Math.imul(z ^ (z >>> 15), 0x2c1b3c6d); z = Math.imul(z ^ (z >>> 12), 0x297a2d39); return makeRng(z ^ (z >>> 15)); };
/** Players of the same side, side by side: [[0, 2], [1, 3]]. null: nobody has an ally. */
export function sidesOf(teams, n) { if (!teams) return null; const by = new Map(); for (let i = 0; i < n; i++) { const t = teams[i] ?? 'p' + i; (by.get(t) || by.set(t, []).get(t)).push(i); } const l = [...by.values()]; return l.length > 1 && l.some((s) => s.length > 1) ? l : null; }

/**
 * Directions from the middle of the land for every player. u is the way across the river or the strait of the lands that have one, v the way along it (the sea of some lands lies at v = -1).
 * R: tiles from the middle to a home. Answers with { at: [[u, v]] by player, sides, across: where the line between two sides runs, in tiles from the middle, or null }.
 */
export function around({ n, teams = null, spots = 'teams', seed, kind, R }) {
  const rng = dice(seed), ring = n > 8 ? manyRing(n) : (RING[n] || RING[8]).slice(0, n), sides = spots === 'random' ? null : sidesOf(teams, n);
  if (spots === 'random') return { at: shuffle(ring.slice(), rng), sides: null, across: null }; if (!sides) return { at: ring, sides: null, across: null };
  const even = 360 / n; let gap = 1; while (gap < even) { const [x, y] = deg(gap); if (Math.sqrt((x - 1) * (x - 1) + y * y) * R >= ROOM) break; gap++; } gap = Math.min(even * 0.9, Math.max(gap, even * 0.72)); const wide = (360 - gap * (n - sides.length)) / sides.length;
  shuffle(sides, rng); for (const s of sides) shuffle(s, rng); const turn = []; let v = 0; for (const s of sides) for (const [i, p] of s.entries()) { turn.push([p, v]); v += i < s.length - 1 ? gap : wide; }
  const lay = (from) => { const at = []; for (const [p, w] of turn) at[p] = n > 8 ? swell(deg(from + w)) : deg(from + w); return at; };
  if (sides.length === 2) { // one side on each bank: what the land has in the middle lies between them, and the sea is as near to one as to the other
    const at = lay(-gap * (sides[0].length - 1) / 2), left = Math.max(...sides[1].map((p) => at[p][0])), right = Math.min(...sides[0].map((p) => at[p][0])); return { at, sides, across: right > left ? Math.round(R * (left + right) / 2) : null };
  }
  let best = [], low = 1e9; for (let from = 0; from < 360; from += 5) { // three sides and more: turned so that no river runs through a side, or through a home
    const at = lay(from); let cost = 0; if (kind === 'twinbanks') { for (const s of sides) { const w = s.filter((p) => at[p][0] < 0).length; cost += 10 * Math.min(w, s.length - w); } for (const q of at) if (Math.abs(q[0]) * R < 15) cost += 4; } else if (kind === 'longshore') for (const q of at) if (q[1] < -0.8) cost += 2;
    if (cost < low) { low = cost; best = []; } if (cost === low) best.push(at);
  }
  return { at: best[rng.int(best.length)], sides, across: null };
}

/** The same for a land made by hand: which of its starting places every player gets. As its maker had it, unless allies can be brought closer together. */
export function seated(starts, n, teams = null, spots = 'teams', seed = 1) {
  const own = starts.map((_, i) => i), rng = dice(seed); if (spots === 'random') return shuffle(own, rng); const sides = sidesOf(teams, n); if (!sides) return own;
  const D = starts.map((p) => starts.map((q) => Math.sqrt((p.x - q.x) * (p.x - q.x) + (p.y - q.y) * (p.y - q.y)))), cost = (l) => { let c = 0; for (const s of sides) for (let i = 0; i < s.length; i++) for (let j = 0; j < i; j++) c += D[l[s[i]]][l[s[j]]]; return c; };
  let best = own, low = cost(own); for (let t = 0; t < 12; t++) { const l = t ? shuffle(own.slice(), rng) : own.slice(); let c = cost(l); for (let more = true; more;) { more = false; for (let i = 0; i < l.length; i++) for (let j = 0; j < i; j++) { [l[i], l[j]] = [l[j], l[i]]; const q = cost(l); if (q < c - 0.5) { c = q; more = true; } else [l[i], l[j]] = [l[j], l[i]]; } } if (c < low - 0.5) { low = c; best = l; } }
  return best;
}
