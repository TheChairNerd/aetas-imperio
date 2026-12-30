// Makes the land from a seed and a kind of land, or takes one made in the map editor. Same input, same land, on every device.
import { makeRng, noise } from './rng.js';
import { NODE_AMOUNT } from './data.js';
import { around, bulge, MOST } from './seats.js';
/** REEDS: where a river spreads out between reeds. Ships and people on foot both go through it, slowly; it freezes with the river. DEEP: water without a floor that anybody has seen, in the open sea or in a gorge; it never freezes. */
export const T = { GRASS: 0, MEADOW: 1, ROCK: 2, RIVER: 3, LAKE: 4, FORD: 5, SAND: 6, MARSH: 7, REEDS: 8, DEEP: 9 };
/** Water that nobody wades through and that no winter closes. */
export const abyss = (t) => t === T.LAKE || t === T.DEEP;
export const K = { NONE: 0, TREE: 1, BERRY: 2, STONE: 3, SILVER: 4, MEAT: 5, FISH: 6 };
export const MAPS = {
  twinbanks: { name: 'Twin Banks', note: 'One river: a ford in the middle, and two reed marshes that soldiers and ships share. A harsh winter makes it all one road.' },
  meres: { name: 'The Meres', note: 'Shallow lakes with reed marshes, and dry ground winding between them.' },
  deepwood: { name: 'Deepwood', note: 'Thick forest. Cut your own way, and mind who else does.' },
  highpass: { name: 'High Pass', note: 'Ridges of rock with a few narrow gaps worth walling.' },
  openmarch: { name: 'Open March', note: 'Wide grass, little wood, nowhere to hide. Riders like it.' },
  frostring: { name: 'Frost Ring', note: 'A round river guards the richest ground. Two fords and two reed marshes lead in, and a harsh winter opens it.' },
  sounds: { name: 'The Sounds', note: 'Islands in deep water full of fish, with a few fords between them. Ships rule here.' },
  longshore: { name: 'Long Shore', note: 'A deep sea along one side. Fish, trade and land in their back yard.', air: 'south' },
  walls: { name: 'Ringwalls', note: 'Everybody begins behind a stone wall, with woods all around. Time to grow.' },
  goldhill: { name: 'Gold Hill', note: 'Most of the gold lies on one hill in the middle. Four ways lead up.' },
  highmoor: { name: 'High Moor', note: 'Tablelands with steep cliffs. Whoever stands above hits harder.', air: 'north' },
  dunes: { name: 'The Well', note: 'Bare desert, and one great oasis with all the wood.', air: 'desert' },
  saltmarsh: { name: 'Salt Marsh', note: 'Bog everywhere: slow to cross, and nothing can be built on it.', air: 'marsh' },
  keys: { name: 'The Keys', note: 'Dozens of small islands in warm water. A harbour is worth more than a wall.', air: 'south' },
  inland: { name: 'Inland Sea', note: 'One great sea in the middle, and everybody around it.', air: 'south' },
  round: { name: 'Broad Isle', note: 'One wide land with the ocean all around it and two rivers through it. Ships come in through the reed marshes.' },
  wander: { name: 'Wanderers', note: 'No Town Center: a few villagers, some goods, and a free choice where to settle.' },
  holdfast: { name: 'Holdfast', note: 'Everybody begins with a castle, towers and a wall.' },
  cliffs: { name: 'Broken Steppe', note: 'Dry grass, long cliffs and few ways between them. Good for riders who know the way.', air: 'steppe' },
  jungle: { name: 'Rainwood', note: 'Dense wet forest full of game, with bogs between the trees.', air: 'jungle' },
  fjords: { name: 'The Fjords', note: 'Cold arms of the sea cut deep into the land. Pines, fish and iron.', air: 'north' },
  ringsea: { name: 'Horseshoe Sea', note: 'A sea like a horseshoe: the long way by land, the short one by ship.', air: 'north' },
  twinisles: { name: 'Two Isles', note: 'Two great islands, one for each side, and two shallow crossings.' },
  exodus: { name: 'New Shore', note: 'Small home islands, and a big rich empty land in the middle.', air: 'south' },
  lagoon: { name: 'Blue Lagoon', note: 'A ring of palms and white sand round a still blue lagoon. Ships come in where the mangroves stand.', air: 'tropic' },
  volcano: { name: 'Fire Mountain', note: 'A great mountain on a green island. The gold lies round its mouth, and four ways lead up.', air: 'tropic' },
  karst: { name: 'Tower Bay', note: 'Towers of rock with woods on their heads stand in a warm bay. Hard to cross, easy to hide in.', air: 'tropic' },
  mangrove: { name: 'The Mangroves', note: 'River arms wind through a hot green coast. Ships reach nearly everywhere, soldiers get wet feet.', air: 'tropic' },
};
/** How high ground is counted: in steps for every tile, from 0 to TOP. Six of them are a terrace, the height of a common cliff. STEEP: from so many steps on, rock keeps two tiles apart. */
const STEP = 0.45, STEEP = 4;
export const TOP = 25, TERRACE = 6;
/** No land is wider than this. */
export const WIDEST = 336;
export const SIZES = { small: -24, medium: 0, large: 32, huge: 72, giant: 112 };
export const sizeFor = (n, size = 'medium') => (n <= 2 ? 96 : n <= 4 ? 120 : n <= 8 ? 144 : n <= 12 ? 184 : 224) + (SIZES[size] ?? 0);

/** teams: the side of every player. Allies begin together and the land is made for it: one island for each side, one wall around all its homes. spots 'random': anybody anywhere. */
export function generate(N, players, seed, kind = 'twinbanks', teams = null, spots = 'teams') {
  const rng = makeRng(seed), terrain = new Uint8Array(N * N), nodeK = new Uint8Array(N * N), nodeA = new Float32Array(N * N);
  const turned = rng.int(2) === 1, wide = Math.max(1, N / sizeFor(players, 'large')) /* the biggest lands have wider islands and more to find */, big = players > 8, rim = big ? 144 / sizeFor(players) : 1 /* on the biggest lands the homes lie as many tiles from the edge as anywhere else */, far4 = (x, y) => { const dx = x + 0.5 - N / 2, dy = y + 0.5 - N / 2; return big ? bulge(dx, dy) : Math.sqrt(dx * dx + dy * dy); }, own = { frostring: 0.39, walls: 0.315, holdfast: 0.33, keys: 0.35, round: 0.31, exodus: 0.37, ringsea: 0.37, lagoon: 0.345, volcano: 0.345 }[kind] ?? 0.36, out = big ? 0.5 - rim * (0.5 - own) : own, air = MAPS[kind]?.air || '', dry = air === 'desert', lift = new Uint8Array(N * N), built = [];
  const { at: ring, sides, across } = around({ n: players, teams, spots, seed, kind, R: N * out }), shift = Math.max(-N * 0.2, Math.min(N * 0.2, across || 0)), starts = ring.map(([x, y]) => { const sx = Math.round(N / 2 + x * N * out), sy = Math.round(N / 2 + y * N * out); return turned ? { x: sy, y: sx } : { x: sx, y: sy }; });
  const near = (x, y, r) => starts.some((s) => (s.x - x) * (s.x - x) + (s.y - y) * (s.y - y) < r * r), n = (x, y, f, s) => noise(x * f + s * 3.7, y * f + s * 1.3, seed + s);
  /** How far a tile lies from the ground that one side holds: its homes and the way from each to the next. ally(): the nearest side; border(): from the line between the two nearest. */
  const strips = sides?.map((s) => (s.length > 1 ? s.slice(1).map((p, i) => [starts[s[i]], starts[p]]) : [[starts[s[0]], starts[s[0]]]])), toward = (x, y, l) => { let q = 1e9; for (const [a, b] of l) { const ux = b.x - a.x, uy = b.y - a.y, w = ux * ux + uy * uy, t = w ? Math.max(0, Math.min(1, ((x - a.x) * ux + (y - a.y) * uy) / w)) : 0, dx = x - a.x - ux * t, dy = y - a.y - uy * t; q = Math.min(q, dx * dx + dy * dy); } return Math.sqrt(q); };
  const ally = (x, y) => { let q = 1e9; if (strips) for (const l of strips) if (l[0][0] !== l[0][1]) q = Math.min(q, toward(x, y, l)); return q; }, border = (x, y) => { let one = 1e9, two = 1e9; for (const l of strips) { const q = toward(x, y, l); if (q < one) { two = one; one = q; } else if (q < two) two = q; } return (two - one) / 2; };

  /** How far a tile lies from the middle of a reed marsh that is d away, with a ragged edge; below REED it belongs to it. */
  const REED = 4.8, ragged = (d, x, y) => d + (n(x, y, 0.31, 15) - 0.5) * 3.4, spread = (k, off, wide) => { if (off < wide + 1.5) terrain[k] = T.REEDS; else if (off < wide + 3) terrain[k] = T.MARSH; };
  if (kind === 'twinbanks') {
    const mid = new Float32Array(N), fords = [0.2, 0.5, 0.8].map((f) => Math.round(N * f + (rng.float() - 0.5) * N * 0.08)), at = (i, j) => (turned ? i * N + j : j * N + i);
    for (let j = 0; j < N; j++) mid[j] = N / 2 + shift + (noise(j * 0.055, 3.3, seed) - 0.5) * N * 0.13 + (noise(j * 0.16, 9.1, seed) - 0.5) * 3;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const off = Math.abs(i + 0.5 - mid[j]), wide = 2.1 + noise(j * 0.11, 17.7, seed) * 1.3; if (ragged(Math.min(Math.abs(j - fords[0]), Math.abs(j - fords[2])), i, j) < REED) spread(at(i, j), off, wide); else if (off < wide) terrain[at(i, j)] = Math.abs(j - fords[1]) < 2 ? T.FORD : T.RIVER; else if (off < wide + 1.1) terrain[at(i, j)] = T.SAND; }
  } else if (kind === 'frostring') {
    const R = N * 0.2; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const dx = x + 0.5 - N / 2, dy = y + 0.5 - N / 2, r = far4(x, y) + (n(x, y, 0.09, 3) - 0.5) * 5, off = Math.abs(r - R); if (ragged(Math.abs(dy), x, y) < REED) spread(y * N + x, off, 2.6); else if (off < 2.6) terrain[y * N + x] = Math.abs(dx) < 1.6 ? T.FORD : T.RIVER; else if (off < 3.6) terrain[y * N + x] = T.SAND; }
  }
  // The newer lands: each says what one tile is, from how far it lies from the middle (c), from the nearest home (h) and from some noise.
  const mid = N / 2, set = (k, t) => { terrain[k] = t; }, home = (x, y) => { let q = 1e9; for (const s of starts) q = Math.min(q, (x - s.x) * (x - s.x) + (y - s.y) * (y - s.y)); return Math.sqrt(q); }, far = far4, sea = (k, v, deep = 1, beach = 0.08) => { if (v > deep) set(k, T.LAKE); else if (v > deep - beach) set(k, T.SAND); };
  const some = (x, y, k, water = 0.86, crag = 0.87) => { const l = n(x, y, 0.07, 5); if (l > water) set(k, T.LAKE); else if (l > water - 0.04) set(k, T.SAND); else if (n(x, y, 0.12, 9) > crag) set(k, T.ROCK); };
  // High ground: a tile belongs to it where f is above the line; its rim is a cliff but for the ways up.
  const table = (f, open) => { for (let y = 2; y < N - 2; y++) for (let x = 2; x < N - 2; x++) if (!near(x, y, 15) && f(x, y) > 0) lift[y * N + x] = TERRACE; for (let y = 2; y < N - 2; y++) for (let x = 2; x < N - 2; x++) { const k = y * N + x; if (lift[k] && (!lift[k - 1] || !lift[k + 1] || !lift[k - N] || !lift[k + N]) && !open(x, y) && terrain[k] < 2) terrain[k] = T.ROCK; } };
  const NEW = {
    walls: (x, y, k) => some(x, y, k, 0.9, 0.93), holdfast: (x, y, k) => some(x, y, k), wander: (x, y, k) => some(x, y, k, 0.8), goldhill: (x, y, k) => { if (far(x, y) > N * 0.2) some(x, y, k, 0.9); }, highmoor: (x, y, k) => { if (n(x, y, 0.07, 5) > 0.84) set(k, T.LAKE); },
    dunes: (x, y, k) => { const v = far(x, y) / (N * 0.095) + (n(x, y, 0.13, 5) - 0.5) * 0.6; if (v < 0.75) set(k, T.LAKE); else if (v < 2.5 && n(x, y, 0.2, 4) > 0.2) set(k, v < 1.9 ? T.MEADOW : T.GRASS); else if (n(x, y, 0.11, 9) > 0.86) set(k, T.ROCK); else if (n(x, y, 0.09, 14) > 0.76) set(k, T.GRASS); },
    saltmarsh: (x, y, k) => { const v = n(x, y, 0.085, 5) * 0.75 + n(x, y, 0.21, 6) * 0.25, w = Math.min(1, (home(x, y) - 13) / 6); if (v > 0.735) set(k, T.LAKE); else if (v > 0.68) set(k, T.REEDS); else if (v > 1 - 0.55 * w) set(k, T.MARSH); },
    keys: (x, y, k) => { const v = Math.min(home(x, y) / (17 * wide), ally(x, y) / 8, 1.92 - n(x, y, 0.115, 7) * 1.42) + (n(x, y, 0.2, 5) - 0.5) * 0.35; sea(k, v, 1, 0.11); },
    inland: (x, y, k) => { const v = far(x, y) / (N * 0.25) + (n(x, y, 0.08, 5) - 0.5) * 0.5; sea(k, 2 - v, 1, 0.09); if (!terrain[k] && n(x, y, 0.12, 9) > 0.87) set(k, T.ROCK); },
    round: (x, y, k) => { const v = far(x, y) / (N * 0.455) + (n(x, y, 0.09, 5) - 0.5) * 0.16; sea(k, v, 1, 0.05); if (terrain[k] === T.LAKE) return; const dx = x + 0.5 - mid, dy = y + 0.5 - mid, u = turned ? dx * 0.5 + dy * 0.86 : dx * 0.86 - dy * 0.5, w = turned ? dx * 0.86 - dy * 0.5 : dx * 0.5 + dy * 0.86, bend = (n(x, y, 0.05, 8) - 0.5) * 9; for (const o of [-N * 0.11, N * 0.11]) { const off = Math.abs(u - o + bend); if (off < 4.9 && ragged(Math.abs(Math.abs(w) - N * 0.27), x, y) < REED) spread(k, off, 1.9); else if (off < 1.9) set(k, Math.abs(w) < 2 ? T.FORD : T.RIVER); else if (off < 2.7) set(k, T.SAND); } if (!terrain[k] && n(x, y, 0.12, 9) > 0.88) set(k, T.ROCK); },
    cliffs: (x, y, k) => { if (n(x, y, 0.08, 5) > 0.88) set(k, T.LAKE); }, jungle: (x, y, k) => { const v = n(x, y, 0.09, 5); if (v > 0.855) set(k, T.LAKE); else if (v > 0.80) set(k, T.REEDS); else if (v > 0.70) set(k, T.MARSH); },
    fjords: (x, y, k) => { const a = turned ? y : x, b = turned ? x : y, edge = Math.min(a, N - 1 - a) / N / rim, arm = Math.abs(noise(b * 0.085, a < mid ? 2.2 : 7.7, seed + 5) - 0.5), v = edge * 0.72 + arm * 1.05 + (n(x, y, 0.14, 6) - 0.5) * 0.07, w = Math.min(1, home(x, y) / 19); if (v < 0.235 * w) set(k, T.LAKE); else if (v < 0.25 * w) set(k, T.SAND); else if (n(x, y, 0.11, 9) > 0.80) set(k, T.ROCK); },
    ringsea: (x, y, k) => { const r = far(x, y) / N + (n(x, y, 0.09, 5) - 0.5) * 0.06, dy = turned ? x + 0.5 - mid : y + 0.5 - mid, v = 1 + (0.055 - Math.abs(r - 0.205)) * 12; if (dy < -N * 0.09 + (n(x, y, 0.13, 6) - 0.5) * 14 && r > 0.1) return some(x, y, k, 0.95); sea(k, v, 1, 0.16); },
    twinisles: (x, y, k) => { const a = turned ? y : x, b = turned ? x : y, wave = (n(x, y, 0.07, 5) - 0.5) * 9, many = sides && (sides.length > 2 || across === null), off = many ? Math.max(0, border(x, y) + wave * 0.5) : Math.abs(a + 0.5 - mid - shift + wave), rim = Math.min(x, y, N - 1 - x, N - 1 - y) + (n(x, y, 0.12, 6) - 0.5) * 5; if (off < N * 0.075) set(k, (many ? Math.abs(far(x, y) - N * 0.26) < 2 : Math.abs(b - N * 0.3) < 2 || Math.abs(b - N * 0.7) < 2) ? T.FORD : T.LAKE); else if (off < N * 0.075 + 1.3) set(k, T.SAND); else if (rim < 4) set(k, rim < 3 ? T.LAKE : T.SAND); else if (n(x, y, 0.12, 9) > 0.88) set(k, T.ROCK); },
    exodus: (x, y, k) => { const v = Math.min(home(x, y) / (15.5 * wide), ally(x, y) / (11 * wide), far(x, y) / (N * 0.21)) + (n(x, y, 0.12, 5) - 0.5) * 0.4; sea(k, v, 1, 0.09); },
    lagoon: (x, y, k) => { const r = far(x, y), v = Math.min(Math.abs(r / N - out + (n(x, y, 0.08, 5) - 0.5) * 0.06) / (0.095 / Math.sqrt(wide)), (r + (n(x, y, 0.16, 6) - 0.5) * 5) / (8.5 * wide)); sea(k, v, 1, 0.15); if (terrain[k] === T.LAKE || r < N * 0.2) return; const dx = (x + 0.5 - mid) / r, dy = (y + 0.5 - mid) / r; for (const [a, b] of mouths) if (dx * a + dy * b > 0) spread(k, Math.abs((dx * b - dy * a) * r + (n(x, y, 0.07, 8) - 0.5) * 13) + (n(x, y, 0.22, 15) - 0.5) * 2.6, 2.7); },
    volcano: (x, y, k) => { const r = far(x, y); sea(k, r / (N * 0.475) + (n(x, y, 0.08, 5) - 0.5) * 0.17, 1, 0.06); if (!terrain[k] && r > N * 0.24 && n(x, y, 0.12, 9) > 0.88) set(k, T.ROCK); },
    karst: (x, y, k) => { const v = n(x, y, 0.052, 5) * 0.8 + n(x, y, 0.15, 6) * 0.2; if (v > 0.60) set(k, T.LAKE); else if (v > 0.565) set(k, T.SAND); },
    mangrove: (x, y, k) => { const a = (turned ? x : y) + (n(x, y, 0.06, 5) - 0.5) * 12, w = Math.min(1, (home(x, y) - 13) / 5), arm = Math.abs(n(x, y, 0.036, 3) - 0.5) * 1.1 + Math.abs(n(x, y, 0.1, 4) - 0.5) * 0.10, wet = n(x, y, 0.075, 15) > 0.47; if (a < N * 0.14 * rim) set(k, T.LAKE); else if (a < N * 0.14 * rim + 1.8) set(k, wet ? T.REEDS : T.SAND); else if (arm < 0.040 * w) set(k, wet ? T.REEDS : T.RIVER); else if (arm < 0.055 * w) set(k, wet ? T.REEDS : T.SAND); else if (arm < 0.075 * w && wet) set(k, T.MARSH); },
  };
  // Where the ring of the lagoon is broken: half way between neighbours that live far enough from each other, and at two places at least.
  const mouths = []; if (kind === 'lagoon') {
    const way = starts.map((s) => { const x = s.x - mid, y = s.y - mid, l = Math.sqrt(x * x + y * y) || 1, p = y / (Math.abs(x) + Math.abs(y)); return { x: x / l, y: y / l, turn: x >= 0 ? p : 2 - p }; }).sort((a, b) => a.turn - b.turn);
    way.forEach((a, i) => { const b = way[(i + 1) % way.length], cross = a.x * b.y - a.y * b.x, far2 = (a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y); let x = a.x + b.x, y = a.y + b.y; const l = Math.sqrt(x * x + y * y); if (l < 0.2) { x = -a.y; y = a.x; } else { const s = cross < 0 ? -1 / l : 1 / l; x *= s; y *= s; } mouths.push([x, y, cross < 0 ? 4 : far2]); }); mouths.sort((a, b) => b[2] - a[2]); while (mouths.length > 2 && mouths[mouths.length - 1][2] * N * N * out * out < 34 * 34) mouths.pop();
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const k = y * N + x; if (terrain[k] || near(x, y, 14)) continue; const l = n(x, y, 0.07, 5), c = n(x, y, 0.12, 9);
    if (NEW[kind]) NEW[kind](x, y, k); else if (kind === 'sounds') { let q = 1e9; for (const s of starts) { const dx = x - s.x, dy = y - s.y; q = Math.min(q, dx * dx + dy * dy); } const mx = x + 0.5 - N / 2, my = y + 0.5 - N / 2, v = Math.min(Math.sqrt(q) / ((big ? 15.5 : 21) * wide), ally(x, y) / ((big ? 11 : 14) * wide), Math.sqrt(mx * mx + my * my) / (13 * wide)) + (n(x, y, 0.11, 5) - 0.5) * 0.75; if (v > 1.0) terrain[k] = T.LAKE; else if (v > 0.93) terrain[k] = T.SAND; } else if (kind === 'longshore') { const v = (turned ? x : y) + (n(x, y, 0.06, 5) - 0.5) * 13; if (v < N * 0.19 * rim) terrain[k] = T.LAKE; else if (v < N * 0.19 * rim + 1.6) terrain[k] = T.SAND; else if (c > 0.88) terrain[k] = T.ROCK; } else if (kind === 'meres') { const v = n(x, y, 0.075, 5) * 0.8 + n(x, y, 0.2, 6) * 0.2, reeds = n(x, y, 0.055, 15) > 0.60; if (reeds && v > 0.57) terrain[k] = v > 0.605 ? T.REEDS : T.MARSH; else if (v > 0.64) terrain[k] = T.RIVER; else if (v > 0.6) terrain[k] = T.SAND; } else if (kind === 'highpass') { const v = Math.abs(n(x, y, 0.06, 7) - 0.5), w = n(x, y, 0.17, 8); if (v < 0.034 && w < 0.66) terrain[k] = T.ROCK; } else if (kind !== 'openmarch') { if (l > 0.86) terrain[k] = T.LAKE; else if (l > 0.82) terrain[k] = T.SAND; else if (c > 0.87) terrain[k] = T.ROCK; }
    if (!terrain[k] && n(x, y, 0.09, 2) > (dry ? 0.70 : air === 'steppe' ? 0.75 : 0.58)) terrain[k] = T.MEADOW; else if (!terrain[k] && dry) terrain[k] = T.SAND;
  }
  if (kind === 'goldhill') table((x, y) => N * 0.125 + (n(x, y, 0.1, 3) - 0.5) * 4 - far(x, y), (x, y) => Math.abs(x + 0.5 - mid) < 2.6 || Math.abs(y + 0.5 - mid) < 2.6);
  if (kind === 'highmoor') table((x, y) => n(x, y, 0.062, 3) * 0.85 + n(x, y, 0.16, 4) * 0.15 - 0.545, (x, y) => n(x, y, 0.13, 12) > 0.56);
  if (kind === 'cliffs') table((x, y) => n(x, y, 0.045, 3) * 0.8 + n(x, y, 0.11, 4) * 0.2 - 0.51, (x, y) => n(x, y, 0.10, 12) > 0.60);
  // The mountain: its flanks can be walked, streams of old lava lie on them, and its mouth is a bowl behind a wall with four gaps.
  if (kind === 'volcano') {
    const R = N * 0.205, mouth = Math.max(6.5, N * 0.055), peak = Math.min(TOP - 2, Math.round(R * 1.05)); for (let y = 2; y < N - 2; y++) for (let x = 2; x < N - 2; x++) {
      const k = y * N + x, r = far(x, y), d = r + (n(x, y, 0.13, 3) - 0.5) * Math.min(5, r * 0.4); if (d > R || near(x, y, 15)) continue; const dx = Math.abs(x + 0.5 - mid), dy = Math.abs(y + 0.5 - mid), gap = Math.min(dx, dy) < 2.2, s = Math.max(0, Math.min(1, 1 - (d - mouth) / (R - mouth))); lift[k] = Math.round(d < mouth ? peak * 0.7 : gap ? Math.min(peak * 0.72, peak * s * Math.sqrt(s)) : peak * s * Math.sqrt(s));
      if (terrain[k] > T.MEADOW) terrain[k] = T.GRASS; if (!gap && (d >= mouth ? d < mouth + 1.7 : false)) terrain[k] = T.ROCK; else if (!gap && d > mouth + 3 && d < R * 0.9 && n(x, y, 0.15, 9) > 0.70 && Math.abs(dx - dy) > 3) terrain[k] = T.ROCK;
    }
  }
  // Towers of rock: one in most squares of a dozen tiles, on land and in the water, with woods on its head that nobody reaches.
  const crowns = []; if (kind === 'karst') for (let j = 0; j < N; j += 12) for (let i = 0; i < N; i += 12) {
    const cx = i + 3 + rng.float() * 6, cy = j + 3 + rng.float() * 6, r = 2.1 + rng.float() * rng.float() * 3.4, h = Math.min(TOP, Math.round(9 + r * 2.6 + rng.float() * 5)), much = rng.float(); if (much > 0.74 || near(cx, cy, 17 + r) || far(cx, cy) < 9 + r) continue;
    const top = []; for (let y = Math.max(1, Math.floor(cy - r - 2)); y <= Math.min(N - 2, cy + r + 2); y++) for (let x = Math.max(1, Math.floor(cx - r - 2)); x <= Math.min(N - 2, cx + r + 2); x++) { const dx = x + 0.5 - cx, dy = y + 0.5 - cy; if (Math.sqrt(dx * dx + dy * dy) + (n(x, y, 0.35, 11) - 0.5) * 1.6 < r) { const k = y * N + x; lift[k] = h; top.push(k); } }
    for (const k of top) { const rim = !lift[k - 1] || !lift[k + 1] || !lift[k - N] || !lift[k + N]; terrain[k] = rim ? T.ROCK : T.GRASS; if (!rim) crowns.push(k); }
  }
  // The middle is always ground that can be fought over.
  if (!['inland', 'dunes'].includes(kind)) for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) if (x * x + y * y < 27) { const k = ((N >> 1) + y) * N + (N >> 1) + x; if (terrain[k] === T.RIVER) terrain[k] = T.FORD; else if (terrain[k] === T.LAKE || terrain[k] === T.ROCK || terrain[k] === T.REEDS) terrain[k] = T.GRASS; }

  const middle = (x, y) => (x - N / 2) * (x - N / 2) + (y - N / 2) * (y - N / 2) < 36, free = (x, y) => x > 1 && y > 1 && x < N - 2 && y < N - 2 && !nodeK[y * N + x] && (terrain[y * N + x] <= 1 || (dry && terrain[y * N + x] === T.SAND)) && (kind === 'goldhill' || kind === 'volcano' || !middle(x + 0.5, y + 0.5));
  const put = (x, y, what) => { if (!free(x, y)) return false; nodeK[y * N + x] = what; nodeA[y * N + x] = NODE_AMOUNT[what]; return true; };
  const clump = (x, y, what, m) => { for (let r = 0, left = m; r < 5 && left > 0; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (left > 0 && Math.max(Math.abs(i), Math.abs(j)) === r && i * i + j * j <= r * r + 1 && put(x + i, y + j, what)) left--; };
  // Every player gets the same goods at the same distances, turned towards the middle.
  for (const s of starts) {
    const fx = s.x < N / 2 ? 1 : -1, fy = s.y < N / 2 ? 1 : -1, P = (u, v) => [s.x + u * fx, s.y + v * fy]; for (let y = -8; y <= 11; y++) for (let x = -10; x <= 13; x++) { const [i, j] = P(x, y); if (i >= 0 && j >= 0 && i < N && j < N && terrain[j * N + i] !== T.MEADOW) terrain[j * N + i] = dry && n(i, j, 0.14, 4) < 0.62 ? T.SAND : T.GRASS; }
    clump(...P(-6, 3), K.BERRY, 6); clump(...P(3, -7), K.SILVER, 5); clump(...P(-4, -7), K.STONE, 4); clump(...P(9, 6), K.TREE, 20); clump(...P(-9, -2), K.TREE, 20); clump(...P(1, 10), K.TREE, 18); clump(...P(11, -6), K.SILVER, 4); clump(...P(12, 1), K.BERRY, 5);
  }
  const thick = { deepwood: 0.47, openmarch: 0.70, highpass: 0.61, walls: 0.52, goldhill: 0.57, highmoor: 0.60, dunes: 0.80, saltmarsh: 0.60, cliffs: 0.72, jungle: 0.44, fjords: 0.55, keys: 0.52, lagoon: 0.55, volcano: 0.54, karst: 0.57, mangrove: 0.55 }[kind] ?? 0.605, full = ['deepwood', 'jungle'].includes(kind) ? 0.95 : 0.86, grove = (x, y) => (kind === 'dunes' && far(x, y) < N * 0.23 ? -0.34 : kind === 'goldhill' && far(x, y) < N * 0.15 ? 9 : (kind === 'walls' && home(x, y) < 20) || (kind === 'volcano' && far(x, y) < N * 0.1) ? 9 : 0);
  for (const k of crowns) if (rng.float() < 0.8) { nodeK[k] = K.TREE; nodeA[k] = NODE_AMOUNT[K.TREE]; }
  for (let y = 2; y < N - 2; y++) for (let x = 2; x < N - 2; x++) if (!near(x, y, 13) && noise(x * 0.1, y * 0.1, seed + 21) * 0.75 + noise(x * 0.31, y * 0.31, seed + 22) * 0.25 > thick + grove(x, y) && rng.float() < full) put(x, y, K.TREE);
  if (kind === 'goldhill' || kind === 'volcano') for (let t = 0, made = 0; t < 300 && made < 5 + players; t++) { const x = mid - N * 0.10 + rng.int(N * 0.2 | 0) | 0, y = mid - N * 0.10 + rng.int(N * 0.2 | 0) | 0; if (!free(x, y) || far(x, y) > N * 0.10) continue; clump(x, y, made % 5 === 4 ? K.STONE : K.SILVER, 5); made++; }
  const rich = Math.round((players * 3 + ({ openmarch: 7, exodus: 14, cliffs: 7, lagoon: 7 }[kind] ?? 4)) * wide * wide); for (let t = 0, made = 0; t < 600 * wide * wide && made < rich; t++) { const inner = kind === 'frostring' && made % 2 === 0, x = inner ? (N / 2 | 0) - 14 + rng.int(28) : 5 + rng.int(N - 10), y = inner ? (N / 2 | 0) - 14 + rng.int(28) : 5 + rng.int(N - 10); if (near(x, y, 18) || (kind === 'karst' && lift[y * N + x])) continue; if (nodeK[y * N + x] === K.TREE) for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (x + i > 0 && y + j > 0 && x + i < N && y + j < N) nodeK[(y + j) * N + x + i] = 0; if (!free(x, y)) continue; clump(x, y, made % 5 === 4 ? K.BERRY : made % 2 ? K.STONE : K.SILVER, 5); made++; }
  // Fish stand in open water: single shoals, never in a ford or against the edge of the land.
  let wet = 0; for (let k = 0; k < N * N; k++) if (terrain[k] === T.LAKE || terrain[k] === T.RIVER) wet++; const shoals = Math.min((players * 7 + 6) * wide * wide | 0, wet / 55 | 0); for (let t = 0, made = 0; t < 1500 * wide * wide && made < shoals; t++) { const x = 3 + rng.int(N - 6), y = 3 + rng.int(N - 6); let ok = true; for (let j = -1; j <= 1 && ok; j++) for (let i = -1; i <= 1; i++) { const k = (y + j) * N + x + i; if ((terrain[k] !== T.LAKE && terrain[k] !== T.RIVER) || nodeK[k]) ok = false; } if (!ok) continue; nodeK[y * N + x] = K.FISH; nodeA[y * N + x] = NODE_AMOUNT[K.FISH]; made++; }
  // Walls that stand from the beginning, with two gates on every side.
  if (kind === 'walls' || kind === 'holdfast') starts.forEach((s, p) => {
    const r = kind === 'walls' ? 15 : 14, x0 = Math.max(1, s.x - r), x1 = Math.min(N - 3, s.x + r), y0 = Math.max(1, s.y - r), y1 = Math.min(N - 3, s.y + r); for (let i = 0; i <= Math.max(x1 - x0, y1 - y0); i++) for (const [x, y, gate] of [[x0 + i, y0, x0 + i === s.x || x0 + i === s.x + 1], [x0 + i, y1, x0 + i === s.x || x0 + i === s.x + 1], [x0, y0 + i, y0 + i === s.y || y0 + i === s.y + 1], [x1, y0 + i, y0 + i === s.y || y0 + i === s.y + 1]]) { if (x > x1 || y > y1 || (sides && sides.find((q) => q.includes(p)).some((q) => q !== p && Math.abs(x - starts[q].x) < r && Math.abs(y - starts[q].y) < r))) continue; /* one wall around neighbours of the same side */ for (let j = -1; j <= 1; j++) for (let q = -1; q <= 1; q++) { const k = (y + j) * N + x + q; if (x + q > 0 && y + j > 0 && x + q < N && y + j < N) { nodeK[k] = 0; nodeA[k] = 0; if (terrain[k] > 1) terrain[k] = T.GRASS; } } if (!built.some((b) => b.x === x && b.y === y)) built.push({ p, type: gate ? 'gate' : 'wall', x, y }); }
    if (kind === 'holdfast') { const fx = s.x < mid ? 1 : -1, fy = s.y < mid ? 1 : -1, clear = (x, y, w) => { for (let j = y - 1; j <= y + w; j++) for (let i = x - 1; i <= x + w; i++) { nodeK[j * N + i] = 0; nodeA[j * N + i] = 0; terrain[j * N + i] = T.GRASS; } }; const cx = s.x + fx * 6 - 2, cy = s.y + fy * 9 - 2; clear(cx, cy, 4); built.push({ p, type: 'keep', x: cx, y: cy }); for (const [a, b] of [[r - 2, r - 2], [r - 2, 2 - r], [2 - r, r - 2]]) { const x = s.x + fx * a, y = s.y + fy * b; if (x < 2 || y < 2 || x > N - 4 || y > N - 4) continue; clear(x, y, 1); built.push({ p, type: 'tower', x, y }); } }
  });
  join(N, terrain, nodeK, starts); fathom(N, terrain, seed); for (let k = 0; k < N * N; k++) if (!nodeK[k]) nodeA[k] = 0; const high = lift.some((v) => v) ? lift : null; return { terrain, nodeK, nodeA, height: heights(N, terrain, seed, high), starts, lift: high, built, air, wander: kind === 'wander' };
}

/** Far from every shore the floor of the sea falls away. Beyond the edge of the land the sea goes on. */
function fathom(N, terrain, seed) {
  const d = new Int32Array(N * N), FAR = 1e6; for (let k = 0; k < N * N; k++) d[k] = terrain[k] === T.LAKE ? FAR : 0; const at = (x, y, c) => (x < 0 || y < 0 || x >= N || y >= N ? FAR : d[y * N + x] + c);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = y * N + x; if (d[k]) d[k] = Math.min(d[k], at(x - 1, y, 10), at(x, y - 1, 10), at(x - 1, y - 1, 14), at(x + 1, y - 1, 14)); } for (let y = N - 1; y >= 0; y--) for (let x = N - 1; x >= 0; x--) { const k = y * N + x; if (d[k]) d[k] = Math.min(d[k], at(x + 1, y, 10), at(x, y + 1, 10), at(x + 1, y + 1, 14), at(x - 1, y + 1, 14)); }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (d[y * N + x] > 48 + noise(x * 0.16, y * 0.16, seed + 77) * 34) terrain[y * N + x] = T.DEEP;
}

/** Makes sure everybody can reach everybody without waiting for winter: opens a lane where there is no way. */
export function join(N, terrain, nodeK, starts) {
  const reach = new Uint8Array(N * N), open = (k) => terrain[k] !== T.ROCK && !abyss(terrain[k]) && terrain[k] !== T.RIVER && !nodeK[k], flood = (s) => { reach.fill(0); const q = [(s.y + 4) * N + s.x]; reach[q[0]] = 1; while (q.length) { const k = q.pop(), x = k % N; for (const m of [x ? k - 1 : -1, x < N - 1 ? k + 1 : -1, k - N, k + N]) if (m >= 0 && m < N * N && !reach[m] && open(m)) { reach[m] = 1; q.push(m); } } };
  for (const s of starts.slice(1)) {
    flood(starts[0]); if (reach[(s.y + 4) * N + s.x]) continue; const m = N / 2 | 0; for (const from of [starts[0], s]) { let x = from.x, y = from.y + 4; for (let i = 0; i < N * 2 && (x !== m || y !== m); i++) { if (Math.abs(m - x) > Math.abs(m - y)) x += m > x ? 1 : -1; else y += m > y ? 1 : -1; for (let v = 0; v < 2; v++) for (let u = 0; u < 2; u++) { const k = Math.min(N - 1, y + v) * N + Math.min(N - 1, x + u); if (terrain[k] === T.RIVER || abyss(terrain[k])) terrain[k] = T.FORD; else if (terrain[k] === T.ROCK) terrain[k] = T.GRASS; nodeK[k] = 0; } } }
  }
}
/** The Long Fire burns in the middle, so there has to be room around it, and a way to it for everybody. */
export function clearMiddle({ N, terrain, nodeK, starts }) {
  const m = N / 2 | 0; for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) if (x * x + y * y < 18) { const k = (m + y) * N + m + x; if (terrain[k] === T.RIVER) terrain[k] = T.FORD; else if (abyss(terrain[k]) || terrain[k] === T.ROCK || terrain[k] === T.REEDS) terrain[k] = T.GRASS; nodeK[k] = 0; }
  join(N, terrain, nodeK, [starts[0], { x: m, y: m - 4 }]);
}
/** A round place of open ground anywhere, for a game type that wants one there, with a way to it. Where the realms live on islands it becomes an island as well, and ships are the way. */
export function clearSpot({ N, terrain, nodeK, starts }, x0, y0, r) {
  for (let y = -r | 0; y <= r; y++) for (let x = -r | 0; x <= r; x++) { const u = x0 + x, v = y0 + y; if (x * x + y * y > r * r + 1 || u < 1 || v < 1 || u >= N - 1 || v >= N - 1) continue; const k = v * N + u; if (terrain[k] === T.RIVER) terrain[k] = T.FORD; else if (abyss(terrain[k]) || terrain[k] === T.ROCK || terrain[k] === T.REEDS) terrain[k] = T.GRASS; nodeK[k] = 0; }
  const open = (k) => terrain[k] !== T.ROCK && !abyss(terrain[k]) && terrain[k] !== T.RIVER && !nodeK[k], seen = new Uint8Array(N * N), q = [y0 * N + x0]; seen[q[0]] = 1; while (q.length) { const k = q.pop(), x = k % N; for (const m of [x ? k - 1 : -1, x < N - 1 ? k + 1 : -1, k - N, k + N]) if (m >= 0 && m < N * N && !seen[m] && open(m)) { seen[m] = 1; q.push(m); } }
  const at = (s) => (s.y + 4) * N + s.x; if (starts.some((s) => seen[at(s)])) return; seen.fill(0); q.push(at(starts[0])); seen[q[0]] = 1; while (q.length) { const k = q.pop(), x = k % N; for (const m of [x ? k - 1 : -1, x < N - 1 ? k + 1 : -1, k - N, k + N]) if (m >= 0 && m < N * N && !seen[m] && open(m)) { seen[m] = 1; q.push(m); } }
  if (starts.every((s) => seen[at(s)])) join(N, terrain, nodeK, [starts[0], { x: x0, y: y0 - 4 }]);
}
/** How the ground rolls by itself, before anybody shapes it. */
export const rolling = (x, y, seed) => noise(x * 0.045, y * 0.045, seed + 31) * 2.6 + noise(x * 0.13, y * 0.13, seed + 32) * 0.7;
/**
 * The height of every corner. lift: the steps of every tile; even: where the ground was shaped by hand and does not roll by itself. Steps run into each other in long
 * slopes, but never across rock: there the ground drops at once. v and x0 … y1 work out one part of a land anew. v.up is what of it is made high ground.
 */
export function heights(N, terrain, seed, lift = null, even = null, v = null, x0 = 0, y0 = 0, x1 = N, y1 = N) {
  const W = N + 1; v ||= new Float32Array(W * W); if (!lift && !even) { v.up = null; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) v[y * W + x] = rolling(x, y, seed); return v; }
  const up = (v.up ||= new Float32Array(W * W)), L = lift || new Uint8Array(N * N), clip = (q) => (q < 0 ? 0 : q > N - 1 ? N - 1 : q), rock = (k) => terrain[k] === T.ROCK;
  const melt = (a) => { let src = Float32Array.from(a); for (let r = 2; r >= 0; r--) { const o = src.slice(); for (let y = clip(y0 - 1 - r); y <= clip(y1 + r); y++) for (let x = clip(x0 - 1 - r); x <= clip(x1 + r); x++) { const k = y * N + x, own = L[k], stone = rock(k); let s = 0, c = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const n = clip(y + j) * N + clip(x + i), d = L[n] - own; if ((d >= STEEP || d <= -STEEP) && (stone || rock(n))) continue; s += src[n]; c++; } o[k] = s / c; } src = o; } return src; };
  const soft = melt(L), calm = even ? melt(even) : null;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const a = clip(y - 1) * N + clip(x - 1), b = clip(y - 1) * N + clip(x), c = clip(y) * N + clip(x - 1), d = clip(y) * N + clip(x), k = y * W + x; up[k] = (soft[a] + soft[b] + soft[c] + soft[d]) / 4 * STEP;
    v[k] = up[k] + rolling(x, y, seed) * (calm ? 1 - (calm[a] + calm[b] + calm[c] + calm[d]) / 4 : 1);
  } return v;
}

// ── lands made by hand ──────────────────────────────────────────────────────────────────────────
// A made land travels as text: runs of a letter and a count. { v, name, N, seed, ground, goods, starts }
const pack = (arr) => { let s = ''; for (let i = 0; i < arr.length;) { let j = i; while (j < arr.length && arr[j] === arr[i]) j++; s += String.fromCharCode(97 + arr[i]) + (j - i > 1 ? j - i : ''); i = j; } return s; };
const unpack = (s, n, max) => { const out = new Uint8Array(n); let i = 0; for (const m of String(s).matchAll(/([a-z])(\d*)/g)) { const v = m[1].charCodeAt(0) - 97, c = m[2] ? +m[2] : 1; if (v > max || i + c > n) return null; out.fill(v, i, i += c); } return i === n ? out : null; };
/** What grows and what the ground looks like: '' is a mild land. */
export const WARM = ['south', 'desert', 'jungle', 'tropic'];      // where it never snows
export const AIRS = ['', 'south', 'desert', 'steppe', 'jungle', 'tropic', 'marsh', 'north'];
export const saveLand = (L) => ({ v: 1, name: String(L.name || 'Unnamed land').slice(0, 40), N: L.N, seed: L.seed | 0, ground: pack(L.terrain), goods: pack(L.nodeK), starts: L.starts.map((s) => [s.x, s.y]), ...(L.lift?.some?.((v) => v) ? { rise: pack(L.lift) } : {}), ...(L.even?.some?.((v) => v) ? { even: pack(L.even) } : {}), ...(L.air ? { air: L.air } : {}), ...(L.placed?.length ? { placed: L.placed.map((e) => [e.t, e.p, Math.round(e.x * 10) / 10, Math.round(e.y * 10) / 10, ...(e.a || e.s ? [e.g || '', e.a | 0, e.s || 10] : e.g ? [e.g] : [])]) } : {}), ...(L.bare ? { bare: 1 } : {}) });
/** Reads a made land, or says what is wrong with it: { land } or { error }. */
export function readLand(o) {
  if (!o || o.v !== 1 || !Number.isInteger(o.N) || o.N < 64 || o.N > WIDEST) return { error: 'This is not an Aetas Imperio land.' }; const N = o.N, terrain = unpack(o.ground, N * N, T.DEEP), nodeK = unpack(o.goods, N * N, 6); if (!terrain || !nodeK) return { error: 'The land is damaged.' };
  if (!Array.isArray(o.starts) || o.starts.length < 2 || o.starts.length > MOST) return { error: 'A land needs two to sixteen starting places.' }; const starts = []; for (const p of o.starts) { const [x, y] = Array.isArray(p) ? p : []; if (!Number.isInteger(x) || !Number.isInteger(y) || x < 6 || y < 6 || x > N - 7 || y > N - 7) return { error: 'A starting place lies too close to the edge.' }; starts.push({ x, y }); }
  for (const [i, s] of starts.entries()) if (starts.some((q, j) => j < i && Math.abs(q.x - s.x) < 14 && Math.abs(q.y - s.y) < 14)) return { error: 'Two starting places are too close together.' };
  for (const s of starts) for (let y = s.y - 4; y <= s.y + 5; y++) for (let x = s.x - 4; x <= s.x + 4; x++) { const k = y * N + x; if (terrain[k] > 1 && terrain[k] !== T.SAND) terrain[k] = T.GRASS; nodeK[k] = 0; }
  /* rise: in steps; high: as it was kept before there were steps, one letter for a whole terrace */ const lift = o.rise ? unpack(o.rise, N * N, TOP) : o.high ? unpack(o.high, N * N, 1)?.map((v) => v * TERRACE) ?? null : null, even = o.even ? unpack(o.even, N * N, 1) : null, air = AIRS.includes(o.air) ? o.air : '', placed = (Array.isArray(o.placed) ? o.placed : []).slice(0, 1200).map((e) => (Array.isArray(e) ? { t: String(e[0]), p: e[1] | 0, x: +e[2] || 0, y: +e[3] || 0, ...(typeof e[4] === 'string' && e[4] ? { g: e[4].slice(0, 20) } : {}), ...(e[5] > 0 ? { a: e[5] & 15 } : {}), ...(e[6] > 0 ? { s: Math.min(30, Math.max(3, e[6] | 0)) } : {}) } : null)).filter((e) => e && e.p >= -1 && e.p < MOST && e.x >= 0 && e.y >= 0 && e.x < N && e.y < N);
  const nodeA = new Float32Array(N * N); for (let k = 0; k < N * N; k++) { const wet = terrain[k] === T.RIVER || abyss(terrain[k]); if (nodeK[k] === K.MEAT || (nodeK[k] === K.FISH ? !wet : nodeK[k] && terrain[k] > 1 && terrain[k] !== T.SAND)) nodeK[k] = 0; } join(N, terrain, nodeK, starts); for (let k = 0; k < N * N; k++) nodeA[k] = NODE_AMOUNT[nodeK[k]];
  return { land: { N, name: String(o.name || 'Unnamed land').slice(0, 40), seed: o.seed | 0, terrain, nodeK, nodeA, starts, height: heights(N, terrain, o.seed | 0, lift, even), lift, even, air, placed, bare: !!o.bare } };
}
