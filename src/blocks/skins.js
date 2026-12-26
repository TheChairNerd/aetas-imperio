// Which real surface a paint gets. A paint carries what it is made of (kind: 0 plain, 1 roof, 2 stone, 3 brick, 4 wood, 5 glass, 6 light) and a number from 0 to 15;
// both together name one row of SKINS, and that row names a picture of public/tex/build.webp (tools/art/textures.py).
const LAYER = { plaster: 0, timber: 1, blocks: 2, shingles: 3, rubble: 4, boards: 5, thatch: 6, plain: 7, cobbles: 8, cloth: 9, soil: 10, brick: 11, slate: 12, barrel: 13, concrete: 14, plating: 15, setts: 16, corrugated: 17, panels: 18, paving: 19 };
/** The numbers paints use. The same number may mean another picture on a roof than on a wall. */
export const SKIN = { plaster: 0, timber: 1, blocks: 2, shingles: 3, rubble: 4, boards: 5, thatch: 6, tiles: 7, upright: 8, cloth: 9, soil: 10, brick: 11, slate: 12, clay: 13, concrete: 14, metal: 15 };
/** Only for plain paints and roofs: numbers that would make no sense there stand for what came later. */
export const MORE = { setts: 2, corrugated: 3, panels: 4, paving: 6, cobbles: 8 };
//            pictures to a tile, how strong, how deep, how rough
const HOW = { plaster: [0.7, 0.85, 0.6, 0.92], timber: [1.6, 0.85, 0.8, 0.86], blocks: [0.92, 1, 1.15, 0.9], shingles: [1, 0.9, 1, 0.9], rubble: [0.85, 0.75, 1.1, 0.92], boards: [1.25, 0.95, 1, 0.86], thatch: [0.95, 0.95, 1.1, 0.98], plain: [1.1, 0.85, 1, 0.88], cobbles: [0.8, 0.85, 1.1, 0.92], cloth: [2.2, 0.5, 0.4, 0.92], soil: [0.8, 0.8, 0.8, 1], brick: [0.95, 0.85, 0.9, 0.92], slate: [0.95, 0.8, 1.15, 0.7], barrel: [1.05, 0.9, 1.2, 0.82], concrete: [0.6, 0.9, 0.7, 0.9], plating: [0.62, 0.62, 0.8, 0.55], setts: [0.95, 0.8, 1, 0.9], corrugated: [0.9, 0.62, 1.1, 0.6], panels: [0.55, 0.8, 0.6, 0.7], paving: [0.8, 0.8, 0.8, 0.86] };
const SETS = [
  ['plaster', 'timber', 'setts', 'corrugated', 'panels', 'boards', 'paving', 'plaster', 'cobbles', 'cloth', 'soil', 'brick', 'slate', 'barrel', 'concrete', 'plating'],
  ['slate', 'timber', 'slate', 'shingles', 'panels', 'boards', 'thatch', 'plain', 'slate', 'cloth', 'corrugated', 'brick', 'slate', 'barrel', 'concrete', 'plating'],
];
/** Five times sixteen rows: [pictures to a tile, strength, depth, roughness, picture, upright?]. */
export const SKINS = Array.from({ length: 80 }, (_, i) => { const kind = i >> 4, n = i & 15, name = kind === 1 ? SETS[1][n] : kind === 0 ? SETS[0][n] : ['plaster', 'timber', 'blocks', 'shingles', 'rubble', 'boards', 'thatch', 'plain', 'boards', 'cloth', 'soil', 'brick', 'slate', 'barrel', 'concrete', 'plating'][n]; return [...HOW[name], LAYER[name], kind !== 1 && n === SKIN.upright && kind !== 0 ? 1 : 0]; });

const { max, min } = Math;
/** c = the paint as written, rgb = what became of it, o = { a: age, r: region, p: people, l: line }. */
export function skinOf(c, [R, G, B], o = {}) {
  const made = c.split('/')[1], a = o.a || 1, r = o.r || 'eu', hi = max(R, G, B), lo = min(R, G, B), sat = hi ? (hi - lo) / hi : 0, hue = hi === lo ? 0 : hi === R ? ((G - B) / (hi - lo) * 60 + 360) % 360 : hi === G ? (B - R) / (hi - lo) * 60 + 120 : (R - G) / (hi - lo) * 60 + 240, named = !c.startsWith('#');
  if (made === 'r') {
    if (named) return r === 'eu' ? (o.p && a > 2 && a < 6 ? SKIN.tiles : SKIN.slate) : a > 5 ? SKIN.slate : SKIN.clay;
    if (a > 5) return o.l === 'co' ? SKIN.soil /* corrugated */ : hue > 80 && hue < 190 && sat > 0.2 ? SKIN.metal : hue < 35 && sat > 0.3 ? SKIN.tiles : SKIN.slate;
    if (hue > 34 && hue < 58 && sat < 0.64 && a < (r === 'as' ? 3 : 4)) return SKIN.thatch; if (r === 'eu') return hue < 34 && sat > 0.3 ? SKIN.tiles : SKIN.slate; return r === 'am' && a > 4 ? SKIN.shingles : SKIN.clay;
  }
  if (made === 's') return a < 3 ? SKIN.rubble : SKIN.blocks; if (made === 'b') return SKIN.brick; if (made === 'w') return r === 'am' && a > 4 || a > 6 ? SKIN.boards : SKIN.upright;
  if (named || made) return SKIN.plaster;
  if (a > 4 && sat < 0.2) { const cold = hi < 70 || hue > 170 && hue < 260 && sat > 0.06; if (a === 5) return cold ? SKIN.metal : SKIN.plaster; if (cold) return SKIN.metal; if (o.l === 'co') return a === 8 && hi < 120 ? SKIN.metal : SKIN.concrete; if (a > 6 && hi > 200) return o.l === 'ws' && a === 8 ? SKIN.plaster : MORE.panels; return hi < 225 ? SKIN.concrete : SKIN.plaster; }
  return SKIN.plaster;
}

/** How a window is divided: [across, up, thickness of the bars, 1 = leaded diamonds 2 = paper 3 = pierced screen 4 = a dark hole], and the paint of its bars. */
export const PANES = [[1, 1, 0.02, 0, '#6b6f72'], [1, 2, 0.11, 4, '#5a4028'], [4, 5, 0.035, 1, '#2b2a28'], [4, 5, 0.05, 2, '#5b3a22'], [5, 6, 0.09, 3, '#6b4a2e'], [2, 4, 0.045, 0, '#e9e2d0'], [3, 4, 0.035, 0, '#3d4549'], [2, 1, 0.03, 0, '#c9ced0'], [1, 1, 0.025, 0, '#22272b'], [3, 2, 0.03, 0, '#eef2ea'], [2, 3, 0.05, 0, '#6e675c']];
/** Which of them a building of this age, region and line has. */
export function paneOf({ a = 1, r = 'eu', l = 'fm' } = {}) { return a < 4 ? (r === 'as' && a > 1 ? 3 : r === 'me' && a > 2 ? 4 : 1) : a === 4 ? { eu: 2, am: 1, as: 3, me: 4 }[r] : a === 5 ? 5 : l === 'co' ? (a === 8 ? 6 : 10) : a === 6 ? 6 : l === 'ws' ? 9 : a === 7 ? 7 : 8; }
