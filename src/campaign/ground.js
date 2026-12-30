// The land of the proving ground (ui/proving.js): eight small towns round a wood with a lake.
import { paint, T, K } from './lands.js';
import { BUILDINGS } from '../sim/data.js';

export const A = 24, B = 56; const N = 112, C = 88;
// [player, age, people, government, where, name of the place or nothing for the age's own, rows of houses, who walks about]
export const TOWNS = [
  [0, 3, 'aldermark', 'ws', A, A, 'Village', ['cottage,cottage,granary,cottage', 'cottage,hall,abbey', 'forge,market,cottage', 'field,field,sawpit'], 'settler,settler,hewer,hewer,warden,outrider'],
  [1, 4, 'korrund', 'ws', B, A - 2, 'Castle', ['tower,wall,wall,wall,wall,wall,wall,gate,wall,wall,wall,wall,wall,wall,tower', 'keep,college,stable', 'yard,cottage,cottage,cottage', 'butts,market,cottage'], 'gunner,gunner,warden,warden,ironrider,ironrider'],
  [2, 5, 'vessany', 'ws', C, A, '', ['cottage,cottage,cottage,granary', 'hall,market,forge', 'yard,abbey,cottage', 'sawpit,delving,cottage,cottage'], 'trooper,trooper,trooper,raider,raider,fieldgun'],
  [3, 6, 'aldermark', 'fm', A - 2, B, '', ['cottage,cottage,cottage,cottage', 'hall,market,yard', 'plant,forge,cottage', 'workyard,cottage,granary'], 'trooper,trooper,trooper,tank,tank,fieldgun'],
  [4, 7, 'oyuun', 'fm', C + 2, B, '', ['cottage,cottage,cottage,cottage', 'hall,market,lab', 'missiles,airfield', 'plant,yard,cottage'], 'trooper,trooper,grenadier,tank,tank,carrier,rover'],
  [5, 8, 'aldermark', 'fm', A, C, 'fm', ['cottage,cottage,cottage', 'hall,market,yard', 'plant,lab,cottage'], 'trooper,trooper,trooper,rover,rover'],
  [6, 8, 'vessany', 'ws', B, C + 2, 'ws', ['cottage,cottage,cottage', 'hall,market,yard', 'plant,lab,cottage'], 'trooper,trooper,trooper,tank,tank'],
  [7, 8, 'korrund', 'co', C, C, 'co', ['cottage,cottage,cottage,cottage', 'hall,market,yard', 'plant,lab,cottage'], 'trooper,trooper,trooper,tank,tank'],
];

/** Eight small towns, one for every age and government, round a wood with a lake. */
export function provingLand() {
  const b = paint(N, 46), wide = (t) => BUILDINGS[t].size; b.blob(B, 40, 30, 9, T.MEADOW, 0.7).blob(40, 72, 16, 12, T.MEADOW, 0.7).blob(B + 9, B + 3, 8, 6, T.LAKE, 0.4).blob(72, 74, 6, 4, T.ROCK, 0.6).blob(38, 40, 4, 5, T.ROCK, 0.6);
  b.wood(B - 7, B, 11, 10, 0.75).wood(40, 24, 5, 12, 0.6).wood(72, 24, 5, 12, 0.6).wood(24, 40, 11, 4, 0.6).wood(88, 40, 11, 4, 0.6).wood(24, 72, 11, 4, 0.6).wood(90, 72, 10, 4, 0.6).wood(40, 90, 5, 11, 0.6).wood(72, 90, 5, 11, 0.6).rim(6, 0.8);
  for (const [p, , , , cx, cy, , rows, folk] of TOWNS) {
    b.clear(cx, cy, 11); const lists = rows.map((r) => r.split(',')), tall = lists.map((l) => Math.max(...l.map(wide))), gap = 1, high = tall.reduce((a, v) => a + v + gap, -gap); let y = Math.round(cy - high / 2);
    lists.forEach((l, j) => { const wall = BUILDINGS[l[1]]?.wall, g = wall ? 0 : gap, w = l.reduce((a, t) => a + wide(t) + g, -g); let x = Math.round(cx - w / 2); for (const t of l) { const n = wide(t); for (let v = y - 1; v <= y + n; v++) for (let u = x - 1; u <= x + n; u++) { b.nodeK[v * N + u] = 0; b.terrain[v * N + u] = T.GRASS; } b.put(t, p, x, y); x += n + g; } y += tall[j] + gap; });
    folk.split(',').forEach((t, i) => b.put(t, p, cx - 4 + i * 1.3, cy + high / 2 + 1.8 + (i % 2) * 0.7));
    for (const [u, v] of [[-10, -5], [-10, 3], [10, -4], [10, 5], [-6, 10], [7, 10], [-9, 8], [9, -8]]) b.wood(cx + u, cy + v, 1.3, 1.3, 0.8);      // a few trees next to the houses
  }
  b.heap(K.SILVER, 46, 40, 7).heap(K.STONE, 68, 40, 7).some('sheep', 0, 4, 14, 33).some('galley', 1, 1, B + 8, B + 2).some('gunship', 2, 1, B + 12, B + 5); return b.land('Proving ground', TOWNS.map(([, , , , x, y]) => [x, y + 12]));
}
