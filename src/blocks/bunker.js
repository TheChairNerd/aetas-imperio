// Techno-imperialism builds for the day after: in the Space Age its buildings stand on a platform that goes down, and blast doors close over them.
// A building comes in parts: 'up' = the building and its platform, 'rim' = the frame in the ground and the wire on it, 'pit' = the shaft, 'leafa' and 'leafb' = the doors.
import { barbed } from './wire.js';
import { gear } from './politics.js';
import { star, NO } from './regimes.js';
const { PI, round, min, max } = Math, DARK = '#2c2b29', PLATE = '#4d4b46', EDGE = '#5b5852', YELLOW = '#c9a63a', LAMP = '#ff5a34/*', LIT = '#ffab45/*';
/** How far the shaft stays inside the squares of the building; the land is cut open in eighths of a tile. */
export const INSET = 0.125;
/** Which can hide. The Wonder, walls, fields, docks, rails, the old tower and the Doomsday Silo have to stand it. */
export const hides = (key) => ['hall', 'cottage', 'market', 'abbey', 'keep', 'college', 'granary', 'sawpit', 'delving', 'steel', 'oil', 'chips', 'plant', 'lab', 'yard', 'butts', 'stable', 'forge', 'workyard', 'airfield', 'missiles', 'outpost', 'guntower'].includes(key);

/** Yellow and black along an edge, from one end to the other. */
function warn(k, x, y, z, L, t, along) { const n = max(3, round(L / 0.17)); for (let i = 0; i < n; i++) if (i % 2 === 0) { const u = ((i + 0.5) / n - 0.5) * L; k.box(YELLOW, x + (along ? u : 0), y, z + (along ? 0 : u), along ? L / n : t, 0.012, along ? t : L / n); } }
export function platform(k, w, d) { const W = w - 2 * INSET, D = d - 2 * INSET; k.box('#45433e', 0, -0.3, 0, W, 0.314, D); for (const s of [-1, 1]) { warn(k, 0, 0.012, s * (D / 2 - 0.05), W, 0.07, true); warn(k, s * (W / 2 - 0.05), 0.012, 0, D - 0.2, 0.07, false); } }
export function rim(k, key, w, d) {
  const t = INSET + 0.03; for (const s of [-1, 1]) { k.box(DARK, 0, -0.2, s * (d / 2 - t / 2 + 0.03), w + 0.06, 0.29, t); k.box(DARK, s * (w / 2 - t / 2 + 0.03), -0.2, 0, t, 0.29, d - 2 * t + 0.06); warn(k, 0, 0.088, s * (d / 2 - t / 2 + 0.03), w, 0.05, true); warn(k, s * (w / 2 - t / 2 + 0.03), 0.088, 0, d - 0.3, 0.05, false); }
  if (w > 1) for (const s of [-1, 1]) for (const q of [-1, 1]) { k.box(EDGE, s * (w / 2 - 0.05), 0, q * (d / 2 - 0.05), 0.15, 0.2, 0.15); k.cyl(LAMP, s * (w / 2 - 0.05), 0.2, q * (d / 2 - 0.05), 0.045, 0.07, 0.035, 8); }
  barbed(k, key, 8, w, d);
}
export function pit(k, w, d) {
  const W = w - 2 * INSET, D = d - 2 * INSET; for (const [y, h, c] of [[-0.75, 0.75, '#57544d'], [-1.7, 0.95, '#34322e'], [-3.4, 1.7, '#141312']]) for (const s of [-1, 1]) { k.box(c, 0, y, s * (D / 2 + 0.06), W + 0.24, h, 0.12); k.box(c, s * (W / 2 + 0.06), y, 0, 0.12, h, D); } k.box('#090908', 0, -3.45, 0, W + 0.2, 0.06, D + 0.2);
  const n = max(2, round(W / 0.8)), m = max(2, round(D / 0.8)); for (let i = 0; i <= n; i++) k.box('#24231f', (i / n - 0.5) * (W - 0.12), -3.4, -D / 2 + 0.03, 0.09, 3.36, 0.06); for (let i = 0; i <= m; i++) k.box('#24231f', -W / 2 + 0.03, -3.4, (i / m - 0.5) * (D - 0.12), 0.06, 3.36, 0.09);
  for (const y of [-0.42, -1.5]) { k.box(LIT, 0, y, -D / 2 + 0.012, W * 0.86, 0.035, 0.02); k.box(LIT, -W / 2 + 0.012, y, 0, 0.02, 0.035, D * 0.86); } if (w > 1) for (let i = 0; i < 16; i++) k.box(EDGE, W * 0.32, -0.16 - i * 0.18, -D / 2 + 0.07, 0.3, 0.025, 0.05);
}
/** One leaf, its outer side up at y = 0; the seam is on the right, at x = +half its width. */
export function leaf(k, key, w, d, second, v = 0) {
  const W = w / 2 - INSET, D = d - 2 * INSET, x = W / 2; k.box(PLATE, 0, -0.17, 0, W, 0.17, D); k.box(DARK, x - 0.03, -0.19, 0, 0.06, 0.18, D); warn(k, x - 0.075, 0.0, 0, D, 0.13, false); if (w === 1) { k.box('edge', -0.04, 0, 0, W * 0.5, 0.012, D * 0.62); k.box('team', -0.04, 0, 0, W * 0.4, 0.022, D * 0.54); return; }
  const n = max(2, round(D / 0.62)); for (let i = 0; i <= n; i++) k.box(EDGE, -0.09, 0, (i / n - 0.5) * (D - 0.12), W - 0.2, 0.045, 0.1); k.box(EDGE, -x + 0.07, 0, 0, 0.12, 0.055, D); for (let i = 0; i < n; i++) for (const u of [-0.36, 0.3]) k.cyl(DARK, u * W, 0, ((i + 0.5) / n - 0.5) * (D - 0.12), 0.026, 0.022, 0.02, 6);
  // the owner is known by the colour even when nobody is at home
  k.box('edge', -0.09, 0.03, 0, W * 0.62, 0.02, D * 0.46); k.box('team', -0.09, 0.035, 0, W * 0.56, 0.026, D * 0.42); const s = min(W * 0.62, D * 0.42) * 0.42;
  if (second) k.at(-0.09, 0.062, 0, () => { gear(k, '#c99a3a', 0, 0, 0, s, 0.02); star(k, '#b3221a', 0, 0, 0.03, s * 0.62, 0, 0.03); }, { turn: -PI / 2 + PI, tilt: -PI / 2 }); else { const str = String(NO[key] || (key === 'cottage' ? v % 9 + 1 : { hall: 0, market: 17, keep: 19, abbey: 21 }[key]) || 0).padStart(2, '0'), q = min(s * 1.25, W * 0.5 / 1.4); k.at(-0.09, 0.06, 0, () => k.text('#e6e0d2', 0, -q / 2, 0, str, q, 'f', 0.015), { turn: PI / 2, tilt: -PI / 2 }); }
}
