// Barbed wire: everything that communism builds stands behind it. Industrial Age: wooden posts and strands; Modern: concrete posts with bent arms and a coil; Space: steel posts, two coils, red lamps.
const { PI, cos, sin, max, round, hypot, atan2 } = Math, STRAND = ['#6f685c', '#6f7478', '#85878a'];
/** A coil of wire from one point to another, lying at height y. */
export function coil(k, x0, z0, x1, z1, y, r = 0.09, c = STRAND[1], step = 0.17) { const L = hypot(x1 - x0, z1 - z0), n = max(1, round(L / step)), turn = atan2(x1 - x0, z1 - z0); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; k.at(x0 + (x1 - x0) * t, y, z0 + (z1 - z0) * t, () => k.ring(c, 0, 0, 0, r, 0.0085, false, 7, 3), { turn: turn + (i % 2 ? 0.5 : -0.5) }); } }
/** One stretch of fence in the manner of the age, from one point to another; out = which way is outside. */
function stretch(k, a, x0, z0, x1, z1, out) {
  const L = hypot(x1 - x0, z1 - z0), n = max(1, round(L / 0.5)), at = (t) => [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t], c = STRAND[a - 6], [ox, oz] = out;
  if (a === 6) { for (let i = 0; i <= n; i++) { const [x, z] = at(i / n); k.beam('#5d4830', [x, 0, z], [x + ox * 0.01, 0.4, z + oz * 0.01], 0.022, 0.018, 5); } for (const y of [0.13, 0.25, 0.37]) { k.beam(c, [x0, y, z0], [x1, y, z1], 0.0085, 0.0085, 3); const m = round(L / 0.17); for (let i = 0; i < m; i++) { const [x, z] = at((i + 0.5 + y) / (m + 0.5)); for (const s of [-1, 1]) k.beam(c, [x - 0.024, y - 0.032 * s, z - 0.024], [x + 0.024, y + 0.032 * s, z + 0.024], 0.007, 0.007, 3); } } return; }
  const h = a === 7 ? 0.42 : 0.46, arm = 0.07, post = a === 7 ? '#a8a398' : '#3a3937'; for (let i = 0; i <= n; i++) { const [x, z] = at(i / n); k.box(post, x, 0, z, 0.045, h, 0.045); k.beam(post, [x, h - 0.02, z], [x + ox * arm, h + 0.1, z + oz * arm], 0.018, 0.014, 4); if (a === 8 && i % 3 === 1) k.ball('#ff3a24/*', x, h + 0.13, z, 0.02, 5); }
  for (const y of a === 7 ? [0.12, 0.24, 0.36] : [0.18, 0.34]) k.beam(c, [x0, y, z0], [x1, y, z1], 0.0065, 0.0065, 3); coil(k, x0 + ox * arm * 0.4, z0 + oz * arm * 0.4, x1 + ox * arm * 0.4, z1 + oz * arm * 0.4, h + 0.07, 0.085, c); if (a === 8) coil(k, x0 - ox * 0.05, z0 - oz * 0.05, x1 - ox * 0.05, z1 - oz * 0.05, 0.1, 0.095, c, 0.24);
}
/** Round a plot w wide and d deep, with a gap for the gate in the middle of the front. */
function round4(k, a, w, d, y = 0, gate = Math.min(1.1, w * 0.3)) {
  const X = w / 2, Z = d / 2; k.at(0, y, 0, () => { if (gate) { stretch(k, a, -X, Z, -gate / 2, Z, [0, 1]); stretch(k, a, gate / 2, Z, X, Z, [0, 1]); if (a > 6) for (const s of [-1, 1]) { k.box(a === 7 ? '#8a867c' : '#3a3937', s * gate / 2, 0, Z, 0.08, 0.62, 0.08); if (a === 8) k.box('#ffb04a/*', s * gate / 2, 0.5, Z + 0.035, 0.05, 0.05, 0.02); } } else stretch(k, a, -X, Z, X, Z, [0, 1]); stretch(k, a, X, Z, X, -Z, [1, 0]); stretch(k, a, X, -Z, -X, -Z, [0, -1]); stretch(k, a, -X, -Z, -X, Z, [-1, 0]); });
}
/** Puts the wire where this building needs it. */
export function barbed(k, key, a, w, d) {
  if (key.startsWith('rail')) return; const c = STRAND[a - 6];
  if (key === 'wall') { const y = [1.19, 1.26, 1.24][a - 6]; if (a < 8) for (let i = 0; i < 6; i++) k.beam(a === 6 ? '#5d4830' : '#a8a398', [(i / 5 - 0.5) * 2.7, y - 0.2, 0], [(i / 5 - 0.5) * 2.7, y + 0.05, 0], 0.018, 0.014, 4); coil(k, -1.45, 0, 1.45, 0, y, a === 8 ? 0.13 : 0.11, c, 0.16); if (a === 6) k.beam(c, [-1.45, y + 0.05, 0], [1.45, y + 0.05, 0], 0.008, 0.008, 3); return; }
  if (key === 'gate') { coil(k, -0.44, 0, 0.44, 0, 1.4, 0.11, c, 0.15); for (const s of [-1, 1]) coil(k, s * 1.02, 0, s * 1.45, 0, 1.02, 0.1, c, 0.15); return; }
  if (w === 1 && key !== 'fishtrap') { const r = 0.46; for (const [p, q, s, t] of [[-r, r, r, r], [r, r, r, -r], [r, -r, -r, -r], [-r, -r, -r, r]]) coil(k, p, q, s, t, 0.09, 0.085, c, 0.15); return; }
  if (key === 'fishtrap') { coil(k, 0.13, 0.44, 0.45, 0.44, 0.09, 0.05, c, 0.1); coil(k, 0.45, 0.44, 0.45, 0.13, 0.09, 0.05, c, 0.1); return; }
  if (key === 'harbour') { if (a === 8) { k.at(0, 0.54, -0.55, () => round4(k, a, 2.5, 1.5, 0, 1.5)); return; } k.at(0, 0.18, 0, () => { stretch(k, a, -1.42, -1.42, 1.42, -1.42, [0, -1]); stretch(k, a, 1.42, -1.42, 1.42, -0.08, [1, 0]); stretch(k, a, -1.4, 1.45, -1.4, -1.42, [-1, 0]); }); return; }
  if (key === 'beacon') { round4(k, a, 4.86, 4.86, 0.14, 1.3); return; }
  round4(k, a, w - 0.1, d - 0.1);
}
