// The railway between two Markets, from the Steam Age on: track, station and one train for each age. It runs along x; the engine looks to the right.
const { PI, cos, sin } = Math, IRON = '#7c8288', DARK = '#26282b', GOLD = '#d9b24a';
/** How high the wheels, or the magnets, are above the ground. */
const UP = { 5: 0.14, 6: 0.14, 7: 0.15, 8: 0.5 };

export function track(k, o, L = 1) {
  if (o.a === 8) { // a beam on legs that carries by magnets
    for (let x = -L / 2 + 0.5; x < L / 2; x += 1) { k.taper('#7f8b94', x, 0, 0, 0.34, 0.24, 0.5, 0.2, 0.3); } k.box('#aab4ba', 0, 0.22, 0, L, 0.12, 0.42); k.box('#525c65', 0, 0.34, 0, L, 0.05, 0.6); for (const s of [-1, 1]) { k.box('#e8eef0/*', 0, 0.39, s * 0.2, L, 0.015, 0.05); k.box('#e8eef0/*', 0, 0.345, s * 0.301, L, 0.03, 0.012); } return;
  }
  const late = o.a === 7; k.taper(late ? '#b9b7b0' : '#8d8577', 0, 0, 0, L, 0.06, 0.94, L, 0.76); const n = Math.round(L / 0.2); for (let i = 0; i < n; i++) k.box(late ? '#d3d1ca' : '#6b4a2c/w', -L / 2 + (i + 0.5) * L / n, 0.05, 0, 0.09, 0.045, 0.62); for (const s of [-1, 1]) { k.box(IRON, 0, 0.09, s * 0.19, L, 0.05, 0.035); k.box('#c9ced2', 0, 0.14, s * 0.19, L, 0.006, 0.026); }
  if (late) { for (let x = -L / 2 + 0.5; x < L / 2; x += 3) { k.cyl('#9aa3a8', x, 0, -0.52, 0.028, 1.42, 0.022, 6); k.beam('#9aa3a8', [x, 1.36, -0.52], [x, 1.3, 0.04], 0.014); k.beam('#9aa3a8', [x, 1.12, -0.52], [x, 1.3, 0.0], 0.01); } k.box('#3a3f44', 0, 1.27, 0, L, 0.012, 0.012); k.box('#3a3f44', 0, 1.36, 0, L, 0.008, 0.008); }
}

/** A body along x with rounded edges: stations = [[x, width, floor, roof], …] from the back to the front. */
const shell = (k, c, y, list) => k.loft(c, list.map(([x, w, lo, hi]) => { const a = w / 2, q = Math.min(a * 0.45, (hi - lo) * 0.3), b = q * 0.4; return [[a - b, lo], [a, lo + b], [a, hi - q], [a - q, hi], [-a + q, hi], [-a, hi - q], [-a, lo + b], [-a + b, lo]].map(([z, h]) => [x, y + h, z]); }));
const wheels = (k, y, xs, r, c = DARK, rim = '#8f969b') => { for (const x of xs) for (const s of [-1, 1]) { k.beam(c, [x, y + r, s * 0.15], [x, y + r, s * 0.21], r, r, 12); k.beam(rim, [x, y + r, s * 0.21], [x, y + r, s * 0.218], r * 0.45, r * 0.45, 8); } };
const link = (k, x, y) => k.box(DARK, x, y + 0.1, 0, 0.2, 0.03, 0.05);

function steam(k, y) {
  const G = '#2f5f48', R = '#a8332a'; k.box(R, 1.42, y + 0.12, 0, 1.34, 0.05, 0.36); k.beam(G, [0.98, y + 0.38, 0], [1.92, y + 0.38, 0], 0.165, 0.165, 14); k.beam(DARK, [1.92, y + 0.38, 0], [2.12, y + 0.38, 0], 0.175, 0.175, 14); k.beam('#4a4f52', [2.12, y + 0.38, 0], [2.135, y + 0.38, 0], 0.13, 0.13, 14); for (const x of [1.15, 1.42, 1.7]) k.beam(GOLD, [x, y + 0.38, 0], [x + 0.022, y + 0.38, 0], 0.172, 0.172, 14);
  k.lathe(DARK, 2.0, y + 0.52, 0, [[0.06, 0], [0.05, 0.12], [0.055, 0.22], [0.09, 0.26], [0.08, 0.29]], 10); k.lathe(GOLD, 1.56, y + 0.52, 0, [[0.075, 0], [0.075, 0.07], [0.05, 0.12], [0, 0.135]], 10); k.lathe(GOLD, 1.28, y + 0.52, 0, [[0.045, 0], [0.045, 0.05], [0, 0.09]], 8);
  k.box(G, 0.82, y + 0.16, 0, 0.36, 0.42, 0.42); for (const s of [-1, 1]) k.box('#23303a', 0.82, y + 0.38, s * 0.212, 0.18, 0.13, 0.01); k.box(DARK, 0.8, y + 0.58, 0, 0.48, 0.035, 0.5); wheels(k, y, [1.1, 1.38, 1.66], 0.13, R, GOLD); wheels(k, y, [1.95], 0.075, R); for (const s of [-1, 1]) k.box('#c9ced2', 1.4, y + 0.11, s * 0.232, 0.62, 0.03, 0.015);
  k.box(R, 2.16, y + 0.1, 0, 0.04, 0.08, 0.42); for (const s of [-1, 1]) k.beam(DARK, [2.18, y + 0.14, s * 0.14], [2.26, y + 0.14, s * 0.14], 0.03, 0.035, 8); k.box('#ffe2a0/*', 2.14, y + 0.5, 0, 0.03, 0.06, 0.06);
  k.box(G, 0.28, y + 0.12, 0, 0.52, 0.3, 0.4); k.box('team', 0.28, y + 0.24, 0, 0.525, 0.07, 0.405); for (const x of [0.14, 0.3, 0.44]) k.lump('#211f1e', x, y + 0.4, 0, 0.14, 0.1, x * 9, 6); wheels(k, y, [0.12, 0.44], 0.075); link(k, 0.58, y); link(k, -0.02, y);
  k.box('#8a4a34/w', -0.56, y + 0.13, 0, 0.88, 0.4, 0.42); k.loft('#4c5058', [-1.03, -0.09].map((x) => [0, 1, 2, 3, 4, 5, 6].map((i) => { const a = i / 6 * PI; return [x, y + 0.52 + sin(a) * 0.09, cos(a) * 0.25]; }))); for (const s of [-1, 1]) { k.box('#6d3726/w', -0.56, y + 0.15, s * 0.215, 0.28, 0.34, 0.012); k.box(DARK, -0.56, y + 0.49, s * 0.22, 0.5, 0.02, 0.012); } wheels(k, y, [-0.84, -0.28], 0.075); link(k, -1.06, y);
  k.box('#7d5a36/w', -1.56, y + 0.13, 0, 0.88, 0.06, 0.42); k.rim('#93693d/w', -1.56, y + 0.19, 0, 0.88, 0.42, 0.13, 0.03); for (const [x, c] of [[-1.82, '#e0b045'], [-1.55, '#c9a24a'], [-1.3, '#a57c48/w']]) c.endsWith('w') ? k.box(c, x, y + 0.2, 0, 0.22, 0.24, 0.26) : k.lump(c, x, y + 0.19, 0, 0.17, 0.2, x * 7, 7); wheels(k, y, [-1.84, -1.28], 0.075); k.box('#c8402a/*', -2.01, y + 0.2, 0.12, 0.02, 0.05, 0.05);
}
function diesel(k, y) {
  const M = '#7c2f2a', C = '#ecdfc0'; shell(k, M, y, [[0.38, 0.42, 0.08, 0.5], [1.75, 0.42, 0.08, 0.52], [2.02, 0.4, 0.07, 0.44], [2.18, 0.34, 0.07, 0.34], [2.26, 0.2, 0.09, 0.25]]); shell(k, C, y, [[0.36, 0.44, 0.27, 0.36], [1.78, 0.44, 0.27, 0.36], [2.05, 0.412, 0.27, 0.35], [2.19, 0.35, 0.26, 0.33]]); k.box(DARK, 1.05, y + 0.5, 0, 1.1, 0.03, 0.2); for (const x of [0.7, 1.05, 1.4]) k.beam(DARK, [x, y + 0.53, 0], [x, y + 0.57, 0], 0.07, 0.06, 10);
  k.loft('#9cc4cf/g', [[1.8, 0.475, 0.2], [1.98, 0.4, 0.195]].map(([x, h, w]) => [[x, y + h + 0.052, w - 0.06], [x, y + h - 0.06, w + 0.016], [x, y + h - 0.06, -w - 0.016], [x, y + h + 0.052, -w + 0.06]])); for (const x of [0.62, 0.92, 1.22, 1.52]) for (const s of [-1, 1]) k.box('#9cc4cf/g', x, y + 0.385, s * 0.205, 0.13, 0.08, 0.02); k.beam('#ffe9b0/*', [2.17, y + 0.31, 0], [2.235, y + 0.31, 0], 0.045, 0.045, 10); wheels(k, y, [0.6, 0.85, 1.6, 1.85], 0.085); link(k, 0.27, y);
  k.beam('#c9ced0', [-0.68, y + 0.33, 0], [0.12, y + 0.33, 0], 0.2, 0.2, 14); for (const x of [-0.5, -0.05]) k.beam('team', [x - 0.03, y + 0.33, 0], [x + 0.03, y + 0.33, 0], 0.206, 0.206, 14); k.cyl(IRON, -0.28, y + 0.51, 0, 0.06, 0.07, 0.06, 8); k.box(DARK, -0.28, y + 0.1, 0, 0.86, 0.04, 0.34); wheels(k, y, [-0.55, 0.0], 0.075); link(k, -0.8, y);
  k.box('#5f6f52', -1.4, y + 0.12, 0, 0.98, 0.42, 0.42); k.box('#4b5842', -1.4, y + 0.54, 0, 1.0, 0.03, 0.44); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) k.box('#4b5842', -1.8 + i * 0.16, y + 0.14, s * 0.214, 0.02, 0.38, 0.012); for (const s of [-1, 1]) k.box('#7f8f6c', -1.4, y + 0.14, s * 0.222, 0.3, 0.37, 0.012); wheels(k, y, [-1.7, -1.1], 0.075);
}
function bullet(k, y) {
  const W = '#f3f5f5', nose = (s) => [[1.02, 0.43, 0.04, 0.5], [1.5, 0.43, 0.04, 0.49], [1.8, 0.4, 0.04, 0.4], [2.1, 0.3, 0.04, 0.24], [2.36, 0.12, 0.05, 0.12]].map(([x, ...r]) => [x * s, ...r]); for (const s of [1, -1]) { shell(k, W, y, nose(s)); shell(k, 'team', y, [[1.02 * s, 0.438, 0.15, 0.21], [1.8 * s, 0.408, 0.15, 0.2], [2.1 * s, 0.31, 0.13, 0.17], [2.3 * s, 0.16, 0.1, 0.13]]); k.loft('#22303a/g', [[1.52, 0.5, 0.13], [1.78, 0.415, 0.125]].map(([x, h, w]) => [[x * s, y + h, w], [x * s, y + h - 0.09, w + 0.08], [x * s, y + h - 0.09, -w - 0.08], [x * s, y + h, -w]])); for (const t of [-1, 1]) k.box('#fff2c0/*', 2.14 * s, y + 0.13, t * 0.125, 0.07, 0.025, 0.03); }
  for (const x of [-0.5, 0.5]) { shell(k, W, y, [[x - 0.48, 0.43, 0.04, 0.5], [x + 0.48, 0.43, 0.04, 0.5]]); shell(k, 'team', y, [[x - 0.48, 0.438, 0.15, 0.21], [x + 0.48, 0.438, 0.15, 0.21]]); } for (const x of [-1, 0, 1]) k.box(DARK, x, y + 0.06, 0, 0.05, 0.4, 0.38); for (let i = -5; i <= 5; i++) if (i % 5 || !i) for (const s of [-1, 1]) if (i) k.box('#22303a/g', i * 0.2, y + 0.29, s * 0.212, 0.12, 0.09, 0.014);
  k.beam('#4a5056', [0.42, y + 0.5, 0], [0.56, y + 0.8, 0], 0.012); k.beam('#4a5056', [0.56, y + 0.8, 0], [0.44, y + 1.1, 0], 0.012); k.box('#4a5056', 0.44, y + 1.1, 0, 0.03, 0.015, 0.34);
}
function magnet(k, y) {
  const D = '#e9eef0', B = '#2b333a'; for (const s of [1, -1]) { shell(k, D, y, [[0.86, 0.5, 0.04, 0.52], [1.4, 0.5, 0.04, 0.52], [1.85, 0.44, 0.04, 0.42], [2.2, 0.3, 0.05, 0.25], [2.42, 0.1, 0.09, 0.14]].map(([x, ...r]) => [x * s, ...r])); k.loft(B + '/g', [[1.2, 0.524, 0.15], [1.7, 0.47, 0.14], [2.06, 0.325, 0.08]].map(([x, h, w]) => [[x * s, y + h + 0.004, w], [x * s, y + h - 0.075, w + 0.105], [x * s, y + h - 0.075, -w - 0.105], [x * s, y + h + 0.004, -w]])); shell(k, 'team', y, [[0.86 * s, 0.508, 0.2, 0.25], [1.85 * s, 0.448, 0.19, 0.23], [2.2 * s, 0.31, 0.15, 0.18]]); }
  shell(k, D, y, [[-0.8, 0.5, 0.04, 0.52], [0.8, 0.5, 0.04, 0.52]]); shell(k, 'team', y, [[-0.8, 0.508, 0.2, 0.25], [0.8, 0.508, 0.2, 0.25]]); for (const x of [-0.83, 0.83]) k.box(B, x, y + 0.07, 0, 0.07, 0.4, 0.42); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) k.box('#e8eef0/*', -0.57 + i * 0.38, y + 0.33, s * 0.247, 0.26, 0.055, 0.014); for (const s of [-1, 1]) k.box('#e8eef0/*', 0, y + 0.045, s * 0.2, 3.4, 0.02, 0.05);
}
export function train(k, o) { ({ 5: steam, 6: diesel, 7: bullet, 8: magnet })[o.a](k, UP[o.a]); }

/** A platform behind the track, with a roof, a clock and somebody who has been waiting for a while. */
export function station(k, o) {
  const [floor, post, roof, edge] = { 5: ['#a99f8b/s', '#2f4a3c', '#4c5058/r', '#efe6d0'], 6: ['#a59e8f', '#535d62', '#686e6f', '#d9a32b'], 7: ['#c9cbc8', '#8b969c', '#e3e6e5', '#ef7d2b'], 8: ['#5e6871', '#aab4ba', '#2b333a', '#e8eef0/*'] }[o.a], z = -0.98, h = UP[o.a] + 0.06;
  k.box(floor, 0, 0, z, 3.4, h, 0.72); k.box(edge, 0, h, z + 0.33, 3.4, 0.012, 0.05); for (const x of [-1.2, 0, 1.2]) k.cyl(post, x, h, z - 0.1, 0.03, 0.74, 0.026, 8); if (o.a === 5) k.gable(roof, 0, h + 0.78, z - 0.1, 2.9, 0.2, 0.66, { ridge: 'x', over: 0.04, end: '#efe6d0' }); else k.box(roof, 0, h + 0.74, z - 0.1, 3.0, 0.05, 0.74); if (o.a > 5) k.box(edge, 0, h + 0.745, z + 0.275, 3.0, 0.04, 0.012);
  k.at(0, h + 0.6, z + 0.16, () => { k.beam(DARK, [0, 0, 0], [0, 0, 0.03], 0.095, 0.095, 16); k.beam('#f6f0dd', [0, 0, 0], [0, 0, 0.036], 0.08, 0.08, 16); k.box('#222222', 0, 0, 0.038, 0.01, 0.06, 0.006); k.box('#222222', 0.022, 0, 0.038, 0.045, 0.01, 0.006); });
  for (const x of [-0.65, 0.65]) { k.box('#7a5030/w', x, h + 0.12, z - 0.12, 0.42, 0.025, 0.13); for (const s of [-1, 1]) k.box(DARK, x + s * 0.17, h, z - 0.12, 0.025, 0.12, 0.1); } for (const [x, c] of [[-0.35, '#8a4a5a'], [0.95, '#4f6a86'], [1.35, '#6d6a4a']]) { k.taper(c, x, h, z + 0.08, 0.13, 0.3, 0.1, 0.09, 0.07); k.ball('#d9a77c', x, h + 0.35, z + 0.08, 0.045, 7); } k.box('#8a5f3a/w', -1.35, h, z + 0.02, 0.24, 0.22, 0.22); k.box('#a57c48/w', -1.12, h, z + 0.06, 0.16, 0.16, 0.16);
}

/** v: 0 = five tiles of track with a train on them, 1 = one tile of track, 2 = the train, 3 = the station. */
export function rail(k, o) { const v = o.v || 0; if (v === 3) return station(k, o); if (v !== 2) track(k, o, v ? 1 : 5); if (v !== 1) train(k, o); }
