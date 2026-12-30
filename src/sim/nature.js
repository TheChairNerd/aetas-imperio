// Stones, cliffs, waterfalls and plants that are set down one by one in the map editor. How they look is the matter of view/nature.js; here is what the rules need to
// know of them: their names, how much room they take, and where nobody can walk or build because rock stands there.
/** solid: [x, z, radius] of what is in the way, in tiles, for a piece of size 1 that has not been turned. */
export const STONES = {
  round: { name: 'Boulder', room: 0.5, solid: [[0, 0, 0.42]] }, hewn: { name: 'Broken rock', room: 0.55, solid: [[0, 0, 0.45]] }, split: { name: 'Split rock', room: 0.7, solid: [[0, 0, 0.60]] }, slab: { name: 'Flat rock', room: 0.8 }, heap: { name: 'Rubble', room: 0.9 }, river: { name: 'River stones', room: 0.8 }, shelf: { name: 'Rock ledge', room: 1.0, solid: [[-0.35, 0, 0.55], [0.35, 0, 0.55]] },
  wall: { name: 'Rock face', room: 1.9, solid: [[-1.35, 0, 0.75], [-0.65, 0, 0.95], [0, 0, 1.0], [0.65, 0, 0.95], [1.35, 0, 0.75]] }, needle: { name: 'Rock needle', room: 1.0, solid: [[0, 0, 0.75]] }, arch: { name: 'Rock arch', room: 1.9, solid: [[-1.55, 0, 0.62], [1.60, 0, 0.62]] }, falls: { name: 'Waterfall', room: 1.8, solid: [[-1.1, -0.65, 0.75], [-0.4, -0.65, 0.9], [0.4, -0.65, 0.9], [1.1, -0.65, 0.75], [0, 0.8, 0.6]] },
};
/** Plants of every climate: the photographed tree that is shown, and how tall it stands. */
export const GREENS = {
  bamboo: { name: 'Bamboo', of: ['jungle', 'bamb1'], tall: 2.5 }, banana: { name: 'Banana plant', of: ['jungle', 'ban1'], tall: 1.5 }, treefern: { name: 'Tree fern', of: ['jungle', 'fern1'], tall: 1.6 }, coco: { name: 'Coconut palm', of: ['jungle', 'coco1'], tall: 2.7 }, royal: { name: 'Royal palm', of: ['jungle', 'royal1'], tall: 3.0 }, fanpalm: { name: 'Fan palm', of: ['jungle', 'fan1'], tall: 2.0 }, kapok: { name: 'Kapok tree', of: ['jungle', 'kapok1'], tall: 3.9 }, fig: { name: 'Fig tree', of: ['jungle', 'ficus1'], tall: 3.0 }, rain: { name: 'Rain tree', of: ['jungle', 'rain1'], tall: 3.0 },
  oak: { name: 'Oak', of: ['woods', 'oak1'], tall: 2.7 }, beech: { name: 'Beech', of: ['woods', 'beech1'], tall: 2.8 }, maple: { name: 'Maple', of: ['woods', 'maple1'], tall: 2.5 }, birch: { name: 'Birch', of: ['woods', 'birch1'], tall: 2.6 }, poplar: { name: 'Poplar', of: ['woods', 'poplar1'], tall: 3.2 }, willow: { name: 'Willow', of: ['woods', 'willow1'], tall: 2.5 }, spruce: { name: 'Spruce', of: ['woods', 'spruce1'], tall: 3.1 }, scots: { name: 'Scots pine', of: ['woods', 'scots1'], tall: 3.0 }, larch: { name: 'Larch', of: ['woods', 'larch1'], tall: 2.9 }, umbrella: { name: 'Umbrella pine', of: ['woods', 'umbrella1'], tall: 2.7 },
  date: { name: 'Date palm', of: ['desert', 'date1'], tall: 2.6 }, acacia: { name: 'Acacia', of: ['desert', 'acacia1'], tall: 2.2 }, joshua: { name: 'Joshua tree', of: ['desert', 'josh1'], tall: 1.9 }, quiver: { name: 'Quiver tree', of: ['desert', 'quiv1'], tall: 2.0 }, saguaro: { name: 'Giant cactus', of: ['desert', 'sag1'], tall: 2.0 }, pipes: { name: 'Organ pipe cactus', of: ['desert', 'pipe1'], tall: 1.4 }, agave: { name: 'Flowering agave', of: ['desert', 'cent1'], tall: 1.9 },
};
const has = Object.hasOwn;
/** 'n.' before the name: 'n.arch', 'n.bamboo'. */
export const isNature = (t) => typeof t === 'string' && t.startsWith('n.') && (has(STONES, t.slice(2)) || has(GREENS, t.slice(2)));
export const natureName = (t) => (STONES[t.slice(2)] || GREENS[t.slice(2)]).name;
/** Which way a piece looks is kept as a sixteenth of a turn, and its size in tenths, so that every device works out exactly the same. */
export const TURNS = 16, SIZES = [6, 8, 10, 13, 17], C16 = [1, 0.92388, 0.707107, 0.382683, 0, -0.382683, -0.707107, -0.92388, -1, -0.92388, -0.707107, -0.382683, 0, 0.382683, 0.707107, 0.92388];
export const cos16 = (a) => C16[a & 15], sin16 = (a) => C16[(a + 12) & 15];
/** The tiles that this piece closes. */
export function closes(e, N) {
  const q = isNature(e.t) && STONES[e.t.slice(2)]?.solid; if (!q) return []; const s = (e.s || 10) / 10, c = cos16(e.a || 0), n = sin16(e.a || 0), out = new Set();
  for (const [u, v, r] of q) { const x = e.x + (u * c + v * n) * s, y = e.y + (v * c - u * n) * s, d = r * s; for (let j = Math.floor(y - d); j <= y + d; j++) for (let i = Math.floor(x - d); i <= x + d; i++) if (i >= 0 && j >= 0 && i < N && j < N && (i + 0.5 - x) * (i + 0.5 - x) + (j + 0.5 - y) * (j + 0.5 - y) < d * d) out.add(j * N + i); }
  return [...out];
}
