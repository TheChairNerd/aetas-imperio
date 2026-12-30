// Brings the pictures of the game from their files into the shape in which the graphics card gets them. This runs in the helpers beside the game (packer.js), so that
// neither the menu nor a match ever waits for it; where helpers are not allowed it runs in the page. Knows nothing of three.js.
import { FILM, filmPixels, LEAFY, leafPixels } from './reckon.js';
const surface = (w, h) => (typeof OffscreenCanvas === 'undefined' ? Object.assign(document.createElement('canvas'), { width: w, height: h }) : new OffscreenCanvas(w, h));
/** One picture, at most W wide; or stretched to W × H. */
export async function pixels(url, W, H = 0) {
  const r = await fetch(url); if (!r.ok) throw new Error('Missing picture ' + url); const im = await createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), w = H ? W : Math.min(W, im.width), h = H || Math.round(im.height * w / im.width), g = surface(w, h).getContext('2d', { willReadFrequently: true });
  g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, w, h); im.close(); return { px: new Uint8Array(g.getImageData(0, 0, w, h).data.buffer), w, h };
}
const all = (files, W) => Promise.all(files.map((f, i) => pixels(f, Array.isArray(W) ? W[i] : W)));
const BIG = 6e6;
/** A book of many leaves, cut into parts that one helper can pack in a moment. */
function leaves(px, w, h, layers) { const one = w * h * 4, n = Math.min(layers, Math.max(1, Math.ceil(px.length / BIG))); if (n === 1) return { parts: [px], w, h, layers }; const at = Array.from({ length: n + 1 }, (_, i) => Math.round(i * layers / n)); return { parts: at.slice(1).map((to, i) => px.slice(at[i] * one, to * one)), w, h, layers }; }
const sheet = ({ px, w, h }) => ({ parts: [px], w, h, layers: 1 });

/** How each kind of picture is put together. Every one answers with a list of { parts, w, h, layers }. */
export const COOKS = {
  /** Nothing to fetch for these: they are worked out (reckon.js). */
  film: async ({ N }) => [{ parts: [filmPixels(N)], w: N, h: N, layers: FILM }], leafy: async () => [{ parts: [leafPixels()], w: LEAFY, h: LEAFY, layers: 1 }],
  plain: async ({ files, W }) => (await all(files, W)).map(sheet),
  /** Leaves one below the other, each as high as it is wide. */
  strip: async ({ files: [f], W }) => { const { px, w, h } = await pixels(f, W); return [leaves(px, w, w, h / w)]; },
  /** The grounds: their colours and, in the fourth channel, how high every point of them stands (the blue of the second picture). So every look at a ground brings its height along for nothing. */
  soils: async ({ files, W }) => { const [a, b] = await all(files, W); if (a.w === b.w) for (let i = 3; i < a.px.length; i += 4) a.px[i] = b.px[i - 1]; return [a, b].map(({ px, w, h }) => leaves(px, w, w, h / w)); },
  /** Billows of real smoke (tools/art/smoke.py): r = sunlight on it, g = sky light, a = how thick. Eight ages across, four kinds down. */
  billows: async ({ files: [f], W }) => { const { px: d, w, h } = await pixels(f, W), H = h / 3, n = w * H, px = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { px[i * 4] = d[(n + i) * 4]; px[i * 4 + 1] = d[(2 * n + i) * 4]; px[i * 4 + 3] = d[i * 4]; } return [sheet({ px, w, h: H })]; },
  /** The people, animals and ships: paint + the player's share of it, and facing + metal or glow, one square a figure, `cols` side by side. */
  people: async ({ files, W, cols }) => {
    const [c, n, m] = await all(files, W); for (let i = 0, size = c.w * c.h; i < size; i++) { c.px[i * 4 + 3] = m.px[i * 4]; n.px[i * 4 + 3] = m.px[i * 4 + 2] > 128 ? 255 : m.px[i * 4 + 1] >> 1; }
    return [c, n].map(({ px, w, h }) => { const S = w / cols, rows = h / S; let q = px; if (cols > 1) { q = new Uint8Array(px.length); for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) for (let y = 0; y < S; y++) { const a = ((j * S + y) * w + i * S) * 4; q.set(px.subarray(a, a + S * 4), (((j * cols + i) * S + y) * S) * 4); } } return leaves(q, S, S, rows * cols); });
  },
  /** Trees as reliefs: their own colour + cut-out; sun, sky, depth and leaf or wood; and, for the first sheet, what the sun sees of them. */
  relief: async ({ files, W }) => { const [c, l, m, s] = await all(files, [W, W, W, W / 2]); for (let i = 0, n = c.px.length; i < n; i += 4) { c.px[i + 3] = m.px[i]; l.px[i + 3] = m.px[i + 1]; } const out = [sheet(c), sheet(l)]; if (s) { const rg = new Uint8Array(s.w * s.h * 2); for (let i = 0; i < s.w * s.h; i++) { rg[i * 2] = s.px[i * 4]; rg[i * 2 + 1] = s.px[i * 4 + 1]; } out.push(sheet({ px: rg, w: s.w, h: s.h })); } return out; },
  /** One tree from all round: colour + cut-out; facing, sky and depth. */
  round: async ({ files, W, H }) => { const [c, g, n] = await Promise.all([pixels(files[0], W, H), pixels(files[1], W, H * 2), pixels(files[2], W, H * 3)]), one = W * H * 4, w = new Uint8Array(one); for (let i = 0; i < one; i += 4) { c.px[i + 3] = g.px[i]; w[i] = n.px[i]; w[i + 1] = n.px[one + i]; w[i + 2] = g.px[one + i]; w[i + 3] = n.px[2 * one + i]; } return [sheet({ px: c.px, w: W, h: H }), sheet({ px: w, w: W, h: H })]; },
  /** Three pictures one below the other: paint, facing, and what is open to the sky or shines. */
  three: async ({ files: [f], W }) => { const { px, w, h } = await pixels(f, W), H = h / 3, n = w * H * 4; return [0, 1, 2].map((k) => sheet({ px: px.slice(k * n, k * n + n), w, h: H })); },
  /** An explosion: light from the right, the left, above + thickness; from the front, fire, from behind; and the rest as it is. */
  boom: async ({ files, W }) => { const [a, b, f, ...more] = await all(files, W); for (let i = 0, n = a.px.length; i < n; i += 4) { a.px[i + 3] = b.px[i]; b.px[i] = b.px[i + 1]; b.px[i + 1] = f.px[i]; } return [a, b, ...more].map(sheet); },
};
export const cook = (order) => COOKS[order.cook](order);
