// Loads the surfaces made by tools/art/textures.py. Small devices get them at half size.
import { at } from '../files.js';
import * as THREE from 'three/webgpu';
import { texture, vec4, int } from 'three/tsl';
export const LAYER = { plaster: 0, timber: 1, blocks: 2, shingles: 3, rubble: 4, boards: 5, thatch: 6, tiles: 7, felt: 8, cloth: 9, soil: 10 };
export const GROUND = { grass: 0, lush: 1, leafy: 2, dry: 3, earth: 4, sand: 5, rock: 6, litter: 7, dust: 8, scree: 9 };
export const PLANT = { oak: 0, ash: 1, pine: 2, ivy: 3, grass: 4, dry: 5, flowers: 6, reeds: 7, wheat: 8, fern: 9, vine: 10, spray: 11 };
export const TEX = {};
/** Where a picture lies. Small devices get smaller files (tools/art/halves.py), so that they need not fetch what they would throw away. */
const from = (f) => new URL(at((TEX.small && !/^boom-\w+-[md]\./.test(f) /* tiny, used whole */ ? 'tex/s/' : 'tex/') + f), location.href).href;
/** What the graphics card can read packed: 'bc7' (computers), 'astc' (tablets, phones) or nothing; and for numbers that must stay exact 'bc5' or 'eac'. Told by the stage once the card is known. */
let packing = '', pairing = ''; export const packed = () => packing + (pairing && '+' + pairing);
export function choosePacking(renderer) {
  const gpu = !!renderer.backend?.isWebGPUBackend, q = new URLSearchParams(location.search), can = (f) => { try { return renderer.hasFeature(f); } catch { return false; } }, pack = q.get('pack') /* to try out what phones do */; TEX.webgl = !gpu; if (q.has('plain')) return;
  packing = can('texture-compression-bc') && pack !== 'astc' ? 'bc7' : can('texture-compression-astc') ? 'astc' : '';
  pairing = packing === 'bc7' ? (gpu || renderer.backend?.gl?.getExtension('EXT_texture_compression_rgtc') ? 'bc5' : '') : packing && can('texture-compression-etc2') ? 'eac' : '';
}

// ── the helpers ── they put pictures together and pack them, beside the game. Whoever has nothing to do for a while goes home.
const crew = [], waiting = []; let count = 0, alone = typeof Worker === 'undefined'; const most = Math.min(6, Math.max(1, ((typeof navigator !== 'undefined' && navigator.hardwareConcurrency) || 4) - 1));
/** task: { order } = pictures to put together, or { job } = one to pack. */
const helped = (task) => new Promise((done, fail) => { waiting.push({ task, done, fail }); hand(); });
/** Without helpers the page does it. */
const self = async (j) => { try { j.done(j.task.order ? await (await import('./sheets.js')).cook(j.task.order) : (await import('./squeeze.js')).squeeze(j.task.job)); } catch (e) { j.fail(e); } };
function hire() {
  let w; try { w = new Worker(new URL('./packer.js', import.meta.url), { type: 'module' }); } catch { alone = true; return; } const c = { w, up: false, busy: null, orders: 0, open: new Map(), rest: 0 }; crew.push(c);
  const gone = () => { w.terminate(); crew.splice(crew.indexOf(c), 1); if (!c.up) alone = true; for (const j of c.open.values()) j.task.order ? self(j) : j.fail(new Error('A helper has stopped')); c.open.clear(); hand(); };
  w.onerror = gone; w.onmessage = ({ data }) => { if (data.ready) { c.up = true; hand(); return; } const j = c.open.get(data.id); c.open.delete(data.id); if (c.busy === j) c.busy = null; else c.orders--; if (data.error) { if (data.job) j.task.job = data.job; self(j); } else j.done(data.out); hand(); if (!c.open.size && !c.rest) c.rest = setTimeout(() => { c.rest = 0; if (!c.open.size && !waiting.length) { w.terminate(); crew.splice(crew.indexOf(c), 1); } }, 15000); };
}
function hand() {
  if (alone && !crew.length) { for (const j of waiting.splice(0)) self(j); return; } const up = crew.filter((c) => c.up);
  for (let i = 0; i < waiting.length;) { // whoever fetches pictures mostly waits for the net: that goes on beside the packing
    const j = waiting[i], c = j.task.order ? up.filter((q) => q.orders < 4).sort((a, b) => a.orders - b.orders)[0] : up.find((q) => !q.busy); if (!c) { i++; continue; } waiting.splice(i, 1); clearTimeout(c.rest); c.rest = 0; const id = ++count; c.open.set(id, j); if (j.task.order) c.orders++; else c.busy = j; c.w.postMessage({ id, ...j.task }, j.task.job ? [j.task.job.px.buffer] : []);
  }
  if (!alone && crew.length < most && crew.every((c) => c.up) && waiting.length) hire();
}
const cooked = (cook, files, W, more) => helped({ order: { cook, files: files.map(from), W, ...more } });
const NONE = new Uint8Array(0), join = (list) => { if (list.length === 1) return list[0]; const out = new Uint8Array(list.reduce((n, p) => n + p.length, 0)); let i = 0; for (const p of list) { out.set(p, i); i += p.length; } return out; };
/** Once a picture lies on the graphics card, the page forgets its own copy. */
const lean = (t) => { t.onUpdate = () => { t.onUpdate = null; for (const m of t.mipmaps || []) m.data = NONE; if (t.image?.data) t.image.data = NONE; }; return t; };
/** Makes a picture for the graphics card, packed where it can be. exact: facings and other numbers, which are packed two by two (see exactly()). cut: see squeeze(). mips: false = never seen smaller. */
async function picture({ parts, w, h, layers }, { colour = false, wrap = false, sharp = 4, exact = false, cut = 0, mips = true } = {}) {
  const kind = w % 4 || h % 4 ? '' : exact ? pairing : packing; let t;
  if (kind) {
    const one = w * h * 4, done = await Promise.all(parts.map((px) => helped({ job: { px, w, h, layers: px.length / one, colour, cut, kind, one: !mips } }))), halves = exact ? 2 : 1;
    const all = done[0].map((m, k) => ({ ...m, data: join(Array.from({ length: halves }, (_, f) => done.map((d) => { const n = d[k].data.length / halves; return halves > 1 ? d[k].data.subarray(f * n, f * n + n) : d[k].data; })).flat()) })), n = layers * halves, format = { bc7: THREE.RGBA_BPTC_Format, astc: THREE.RGBA_ASTC_4x4_Format, bc5: THREE.RED_GREEN_RGTC2_Format, eac: THREE.RG11_EAC_Format }[kind];
    t = n > 1 ? new THREE.CompressedArrayTexture(all, w, h, n, format, THREE.UnsignedByteType) : new THREE.CompressedTexture(all, w, h, format, THREE.UnsignedByteType); t.generateMipmaps = false; if (exact) t.userData.pair = layers;
  } else if (layers > 1) { t = new THREE.DataArrayTexture(join(parts), w, h, layers); t.format = THREE.RGBAFormat; t.generateMipmaps = mips; } else { t = new THREE.DataTexture(parts[0], w, h); if (cut) { t.mipmaps = await helped({ job: { px: parts[0], w, h, layers: 1, colour, cut, kind: '' } }); t.generateMipmaps = false; } else t.generateMipmaps = mips; }
  t.wrapS = t.wrapT = wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.anisotropy = sharp; if (colour) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return lean(t);
}
/** What stands in for the pictures of facings that the simplest graphics do without. */
const EVEN = vec4(0.5, 0.5, 0.5, 0.5);
/** Looks at an exact picture: all four numbers, wherever they lie. layer: which leaf of a book. how: what else is to be done to every look, such as its slope (grad). */
export function exactly(T, where, layer = null, how = (look) => look) { if (!T) return EVEN; const n = T.userData.pair, look = (k) => how(layer !== null || n ? texture(T, where).depth(layer === null ? int(k * n) : k ? layer.add(k * n) : layer) : texture(T, where)); return n ? vec4(look(0).rg, look(1).rg) : look(0); }
const plain = (q, format = THREE.RGBAFormat, mips = true) => { const t = new THREE.DataTexture(q.parts[0], q.w, q.h, format); t.magFilter = THREE.LinearFilter; t.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.generateMipmaps = mips; t.needsUpdate = true; return lean(t); };

const soils = async (W, fine) => { const [a, b] = await cooked('soils', ['ground.webp', 'ground-n.webp'], W), o = { wrap: true, sharp: 8 }; return Promise.all([picture(a, { ...o, colour: true }), fine ? picture(b, { ...o, exact: true }) : null]); };
const strip = async (file, W, colour) => { const [q] = await cooked('strip', [file], W); return picture(q, { colour, wrap: true, sharp: 8, exact: !colour }); };
const plants = async (W) => { const [q] = await cooked('plain', ['plants.webp'], W); return picture(q, { colour: true, cut: 100 }); };
const billows = async (W) => { const [q] = await cooked('billows', ['smoke.webp'], W); return plain(q); };
/** Stone (tools/art/rock.py) and the wall of a cliff from its rim down to its foot (tools/art/crags/pack.py): colour around middle grey; slope and depth. */
const rocks = async (W) => { const list = await cooked('plain', ['cliff.webp', 'cliff-n.webp', 'crag.webp', 'crag-n.webp'], [W, W, W * 4, W * 4]); return Promise.all(list.map((q, k) => (k & 1 && TEX.flat ? null : picture(q, { colour: !(k & 1), wrap: true, sharp: 8, exact: !!(k & 1) })))); };
/** Lace and bubbles of foam, and the net of light on the floor of shallow water (tools/art/sea.py). */
const sea = async (W) => { const [q] = await cooked('plain', ['sea.webp'], W), t = plain(q); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
/** The people, animals and ships: [paint, facing], one leaf a figure (sheets.js). */
export async function people(name, W, cols) { const list = await cooked('people', ['', '-n', '-m'].map((f) => name + f + '.webp'), W * cols, { cols }); return Promise.all(list.map((q, k) => (k && TEX.flat ? null : picture(q, { colour: !k, exact: !!k })))); }
/** The grown and photographed trees (tools/art/grow.cjs, woods.py, woodpack.py): their own colour + cut-out; sun, sky, depth and leaf or wood; what the sun sees of them. */
async function woods(cell, set = 'woods') {
  const info = await (await fetch(at(`models/${set}.json`))).json(), [c, l, s] = await cooked('relief', ['', '-l', '-m', '-s'].map((f) => set + f + '.webp'), cell * info.cols), small = plain(s, THREE.RGFormat); small.anisotropy = 4;
  const [colour, light] = await Promise.all([picture(c, { colour: true, cut: 110 }), picture(l)]); return { set, info, cell, colour, light, shadow: small };
}
/** The same trees seen from further round, in steps of 45 degrees (woodpack.py): only fetched when somebody turns the camera that far. */
export async function woodsFrom(k, book) {
  const { cell, info, set } = book, [{ looks }, [c, l]] = await Promise.all([fetch(at(`models/${set}${k}.json`)).then((r) => r.json()), cooked('relief', ['', '-l', '-m'].map((f) => `${set}${k}${f}.webp`), cell * info.cols)]), [colour, light] = await Promise.all([picture(c, { colour: true, cut: 110 }), picture(l)]); return { looks, colour, light };
}
/** Which photographed tree stands for a kind of the old album; two of a kind take turns. */
export const LIKE = {
  woods: { oak: ['oak1', 'oak4'], beech: ['beech1'], maple: ['maple1'], ash: ['ash1'], birch: ['birch1'], poplar: ['poplar1'], willow: ['willow1'], spruce: ['spruce1'], fir: ['fir1'], larch: ['larch1'], scots: ['scots1'], umbrella: ['umbrella1'], palm: ['palm1'] },
  jungle: { kapok: ['kapok1'], rain: ['rain1', 'rain2'], ficus: ['ficus1', 'ficus2'], coco: ['coco1', 'coco3'], royal: ['royal1'], fan: ['fan1'], fish: ['fish1'], ban: ['ban1'], bamb: ['bamb1'], fern: ['fern1'] },
  desert: { acacia: ['acacia1', 'acacia2'], mesq: ['mesq1'], palo: ['palo1'], date: ['date1'], josh: ['josh1'], quiv: ['quiv1'], cand: ['cand1'], sag: ['sag1', 'sag2'], pipe: ['pipe1'], ocot: ['ocot1'], cent: ['cent1'] },
};
/** Trees photographed from all round (tools/art/around.py, aroundpack.py): colour + cut-out; facing, sky and depth; one leaf a tree. */
async function rounds(set, only = null, raw = false) {
  const dir = 'round' + (set === 'woods' ? '' : '-' + set), book = await (await fetch(at(`models/${dir}.json`))).json(), names = Object.keys(book.trees).filter((k) => !only || only.includes(k)), one = CELLS.round, small = one <= book.cell / 2 ? 's/' : '', W = one * book.sides, H = one * book.high.length;
  const list = await Promise.all(names.map((k) => helped({ order: { cook: 'round', files: ['', '-g', '-n'].map((e) => new URL(at(`tex/${dir}/${small}${k}${e}.webp`), location.href).href), W, H } }))), of = (k) => ({ parts: list.map((q) => q[k].parts[0]), w: W, h: H, layers: names.length });
  if (raw) return { ...book, trees: Object.fromEntries(names.map((k) => [k, book.trees[k]])), cell: one, c: of(0), w: of(1) };
  const [colour, way] = await Promise.all([picture(of(0), { colour: true, cut: 110 }), picture(of(1))]); return { ...book, set, cell: one, colour, way, like: LIKE[set] };
}
/** Gold, stone and crags (tools/art/orebake.py): light bodies that share one picture of paint, facing, open sky and shining metal. */
function bodies(info) {
  const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer, geo = {};
  for (const [name, p] of Object.entries(info.pieces)) { const g = geo[name] = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(new Int16Array(bytes(p.pos)), (v) => v / 8192), 3)); g.setAttribute('uv', new THREE.BufferAttribute(Float32Array.from(new Uint16Array(bytes(p.uv)), (v, i) => (i & 1 ? 1 - v / 65535 : v / 65535)), 2)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(p.tri)), 1)); g.computeVertexNormals(); g.computeBoundingSphere(); } return geo;
}
async function ores(W) { const info = await (await fetch(at('models/ore.json'))).json(), geo = bodies(info), list = await cooked('three', ['ore.webp'], W * info.cols), [colour, normal, mask] = await Promise.all(list.map((q, k) => (k === 1 && TEX.flat ? null : picture(q, { colour: !k, exact: k === 1 })))); return { geo, colour, normal, mask }; }
/** Stones, rock faces, the arch and the waterfall (tools/art/wildstone.py, wildpack.py): fetched when the first of them is wanted. Paint around middle grey, facing, open sky. */
let wild = null; export const loadNature = () => (wild ||= (async () => {
  const W = TEX.least ? 512 : TEX.big > 512 ? 2048 : 1024, [info, [c, n, s]] = await Promise.all([fetch(at('models/nature.json')).then((r) => r.json()), cooked('plain', ['nature.webp', 'nature-n.webp', 'nature-s.webp'], [W, W, W / 2])]), [colour, normal, sky] = await Promise.all([picture(c, { colour: true, sharp: 8 }), TEX.flat ? null : picture(n, { exact: true, sharp: 8 }), picture(s)]); return (TEX.nature = { geo: bodies(info), pieces: info.pieces, colour, normal, sky });
})().catch((e) => { wild = null; throw e; }));
/** Single plants out of the albums of all climates, in one book of their own. names: [album, tree] */
export async function plantBook(names) {
  if (names.length < 2) names = [...names, ['woods', names[0][1] === 'oak1' ? 'beech1' : 'oak1']]; // a book of one page is no book to the graphics card
  const sets = [...new Set(names.map((n) => n[0]))], books = await Promise.all(sets.map((s) => rounds(s, names.filter((n) => n[0] === s).map((n) => n[1]), true))), first = books[0], put = (k) => ({ ...first[k], parts: books.flatMap((b) => b[k].parts), layers: books.reduce((n, b) => n + b[k].layers, 0) });
  const [colour, way] = await Promise.all([picture(put('c'), { colour: true, cut: 110 }), picture(put('w'))]); return { sides: first.sides, high: first.high, cell: first.cell, trees: Object.assign({}, ...books.map((b) => b.trees)), set: 'mixed', colour, way, like: {} };
}
/** The pictures of one explosion (tools/art/boom.py), eight across: light from the right, the left, above + thickness; from the front, fire, from behind; and where everything moves next. */
export async function boomSheets(name, W, deep = false) {      // deep: also how near the smoke begins and how far back it goes
  const list = await cooked('boom', ['', '-a', '-f', '-m', ...(deep ? ['-d'] : [])].map((e) => `boom-${name}${e}.webp`), [W, W, W, 9999, 9999]); return Promise.all(list.map((q, k) => (k < 2 ? picture(q, { mips: false, sharp: 1 }) : plain(q, THREE.RGBAFormat, false))));
}
let ready = null, cell = 256; const books = new Map(), circles = new Map(), CELLS = { round: 192 };
/** Lands with plants of their own; everywhere else grow the trees of temperate countries. A match asks for its sheet before the land is laid out. */
const OWN = { jungle: 'jungle', tropic: 'jungle', desert: 'desert' };
export const bookOf = (air) => books.get(OWN[air] || 'woods') || books.get('woods') || [...books.values()][0];
/** The trees of a land photographed from all round, or nothing when they could not be fetched: then the reliefs stand there. */
export const roundOf = (air) => circles.get(OWN[air] || 'woods');
const coming = new Map(), away = (b) => { for (const t of [b.colour, b.light, b.shadow, b.way]) t?.dispose(); }; let wanted = 'woods';
/** Gives back the trees of all other lands. Only when nothing draws them any more. */
export function dropWoods(air) { const own = OWN[air] || 'woods', keep = bookOf(air); for (const [k, b] of books) if (b !== keep) { books.delete(k); away(b); } for (const [k, b] of circles) if (k !== own) { circles.delete(k); away(b); } }
/** since: from when on the match really waits (until then the trees may take their time). Only the plants of this land are fetched and kept. */
export async function loadWoods(air, since = Promise.resolve()) {
  const own = wanted = OWN[air] || 'woods', get = (k) => woods(cell, k).then((b) => { if (wanted === own || !books.size) books.set(k, b); else away(b); }), flat = TEX.least || new URLSearchParams(location.search).get('trees') === 'flat'; // weak machines keep to the reliefs; so does ?trees=flat, to compare
  // The crowns from all round are many pictures: a match waits for them a moment, no longer. Later ones take their places while it is being played (woods.js).
  const patient = (p) => p && Promise.race([p, since.then(() => new Promise((r) => setTimeout(r, 1500)))]);
  await Promise.all([books.has(own) ? null : get(own).catch((e) => { console.warn('No plants for ' + air, e.message); if (own === 'woods') throw e; return get('woods'); }), flat || circles.has(own) ? null : patient(coming.get(own) || coming.set(own, rounds(own).then((b) => { if (wanted === own) circles.set(own, b); else away(b); /* another land was chosen meanwhile */ }, (e) => console.warn('No round trees for ' + own, e.message)).finally(() => coming.delete(own))).get(own))]);
}
/** The surfaces, figures and trees of a match. The menus need none of them: they come in while somebody looks at the street (main.js). */
export function sizes(level = 'high', least = false, flat = false) { const W = least ? 128 : level === 'low' ? 256 : 512; Object.assign(TEX, { cell: W, least, flat, small: level === 'low', big: level === 'high' ? 1024 : W, level }); CELLS.round = { low: 128, mid: 192, high: 256 }[level] || 192; cell = least ? 128 : { low: 160, mid: 192, high: 256 }[level] || 192; }
let puffs = null; export const loadSmoke = () => (puffs ||= billows(TEX.least ? 384 : TEX.level === 'low' ? 768 : 1536).then((t) => (TEX.smoke = t), (e) => { puffs = null; throw e; }));
/** The film of the waves and the leaves of the near trees, worked out beside the game. If that fails the match does it itself. */
const reckoned = () => Promise.all([helped({ order: { cook: 'film', N: TEX.level === 'low' ? 64 : 128 } }).then(([q]) => (TEX.film = q)), TEX.least ? null : helped({ order: { cook: 'leafy' } }).then(([q]) => (TEX.leafy = q))]).catch((e) => console.warn('Not worked out beforehand:', e));
export function loadTextures(level = null) { if (level) sizes(level); const W = TEX.cell, fine = TEX.level !== 'low'; return (ready ||= Promise.all([strip('build.webp', W, true), fine ? strip('build-n.webp', W) : null, soils(TEX.least ? [256, 128] : W, fine), plants(TEX.least ? 512 : TEX.level === 'low' ? 1024 : 2048), loadSmoke(), people('folk', W, 4).then((t) => (TEX.folk = t)), import('./troops.js').then((m) => m.loadFigures()).then((f) => (TEX.figures = f)), ores(W), sea(W), rocks(W), reckoned(), level ? loadWoods('') : null /* the workshop pages */]).then(([build, buildN, [ground, groundN], leaf, , folk, figures, ore, foam, rock]) => Object.assign(TEX, { sea: foam, cliff: rock[0], cliffN: rock[1], crag: rock[2], cragN: rock[3], ore, folk, figures, build, buildN, ground, groundN, plants: leaf }), (e) => { ready = null; throw e; })); }
/** Lays what has come in on the graphics card, one picture after another, so that the first moment of a match need not. pause(): waits for a calm moment; false = enough. */
export async function layOut(renderer, pause) { const seen = new Set(), walk = (v) => { if (!v || typeof v !== 'object' || seen.has(v)) return; seen.add(v); if (v.isTexture) return; for (const q of Array.isArray(v) ? v : [v.colour, v.normal, v.mask, v.light, v.shadow, v.way, v.sky]) walk(q); }; for (const k of ['build', 'ground', 'folk', 'buildN', 'groundN', 'plants', 'ore', 'sea', 'cliff', 'cliffN', 'crag', 'cragN']) walk(TEX[k]); for (const b of [...books.values(), ...circles.values()]) walk([b.colour, b.light, b.shadow, b.way]); for (const t of [...seen].filter((q) => q.isTexture)) { if (!(await pause())) return; renderer.initTexture(t); } }

/** How much sky each corner of a model sees, worked out once by walking through a grid of filled cells. Long faces are cut up first. */
export function bakeShade(geo, { cell = 0.07, reach = 1.1, rays = 40, cut = 0.45, floor = true } = {}) {
  const names = Object.keys(geo.attributes), size = names.map((n) => geo.attributes[n].itemSize); let tris = []; const src = names.map((n) => geo.attributes[n].array), count = geo.attributes.position.count, P = names.indexOf('position');
  const vert = (i) => names.map((_, a) => Array.from(src[a].subarray(i * size[a], i * size[a] + size[a]))), mid = (a, b) => a.map((v, k) => v.map((q, j) => (q + b[k][j]) / 2)), len = (a, b) => Math.hypot(a[P][0] - b[P][0], a[P][1] - b[P][1], a[P][2] - b[P][2]);
  const split = (a, b, c, d) => { const x = len(a, b), y = len(b, c), z = len(c, a), m = Math.max(x, y, z); if (d > 5 || m <= cut) { tris.push(a, b, c); return; } if (m === x) { const q = mid(a, b); split(a, q, c, d + 1); split(q, b, c, d + 1); } else if (m === y) { const q = mid(b, c); split(a, b, q, d + 1); split(a, q, c, d + 1); } else { const q = mid(c, a); split(a, b, q, d + 1); split(q, b, c, d + 1); } };
  for (let i = 0; i < count; i += 3) split(vert(i), vert(i + 1), vert(i + 2), 0); const out = new THREE.BufferGeometry(); names.forEach((n, a) => { const f = new Float32Array(tris.length * size[a]); tris.forEach((v, i) => f.set(v[a], i * size[a])); out.setAttribute(n, new THREE.BufferAttribute(f, size[a])); });
  geo.computeBoundingBox(); const b = geo.boundingBox, x0 = b.min.x - cell, y0 = Math.max(-0.2, b.min.y) - cell, z0 = b.min.z - cell, X = Math.ceil((b.max.x - x0) / cell) + 2, Y = Math.ceil((b.max.y - y0) / cell) + 2, Z = Math.ceil((b.max.z - z0) / cell) + 2, full = new Uint8Array(X * Y * Z), pos = out.attributes.position.array, nor = out.attributes.normal.array, at = (x, y, z) => { const i = (x - x0) / cell | 0, j = (y - y0) / cell | 0, k = (z - z0) / cell | 0; return i < 0 || j < 0 || k < 0 || i >= X || j >= Y || k >= Z ? -1 : (k * Y + j) * X + i; };
  for (let t = 0; t < pos.length; t += 9) { const e = Math.max(Math.hypot(pos[t + 3] - pos[t], pos[t + 4] - pos[t + 1], pos[t + 5] - pos[t + 2]), Math.hypot(pos[t + 6] - pos[t], pos[t + 7] - pos[t + 1], pos[t + 8] - pos[t + 2])), n = Math.max(1, Math.ceil(e / (cell * 0.7))); for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const u = i / n, v = j / n, w = 1 - u - v, k = at(pos[t] * w + pos[t + 3] * u + pos[t + 6] * v, pos[t + 1] * w + pos[t + 4] * u + pos[t + 7] * v, pos[t + 2] * w + pos[t + 5] * u + pos[t + 8] * v); if (k >= 0) full[k] = 1; } }
  const dirs = Array.from({ length: rays }, (_, i) => { const y = 1 - (i + 0.5) / rays * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * r, y, Math.sin(a) * r]; }), ao = new Float32Array(pos.length / 3), memo = new Map();
  for (let i = 0; i < ao.length; i++) { const px = pos[i * 3], py = pos[i * 3 + 1], pz = pos[i * 3 + 2], nx = nor[i * 3], ny = nor[i * 3 + 1], nz = nor[i * 3 + 2], key = `${px.toFixed(2)},${py.toFixed(2)},${pz.toFixed(2)},${nx.toFixed(1)},${ny.toFixed(1)},${nz.toFixed(1)}`; let v = memo.get(key); if (v === undefined) { let open = 0, all = 0; for (const [dx, dy, dz] of dirs) { const w = dx * nx + dy * ny + dz * nz; if (w <= 0.05) continue; all += w; let clear = 1; const step = cell * 1.1; for (let s = cell * 1.9; s < reach; s += step) { const y = py + ny * cell * 0.6 + dy * s; if (floor && y < 0) { clear = Math.min(1, s / reach); break; } const k = at(px + nx * cell * 0.6 + dx * s, y, pz + nz * cell * 0.6 + dz * s); if (k >= 0 && full[k]) { clear = s / reach * 0.6; break; } } open += w * clear; } v = all ? open / all : 1; memo.set(key, v); } ao[i] = v; }
  out.setAttribute('aShade', new THREE.BufferAttribute(ao, 1)); return out;
}
