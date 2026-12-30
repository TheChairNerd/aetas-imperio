// Little pictures of the lands: made by the game's own generator from the same seed, so what one sees is what one gets.
import { generate, sizeFor, readLand, T, K } from '../sim/map.js';
import { seated, MOST } from '../sim/seats.js';
import { TEAM_CSS } from '../view/shared.js';

export const GROUND = { [T.GRASS]: [104, 128, 58], [T.MEADOW]: [124, 146, 66], [T.ROCK]: [128, 124, 116], [T.RIVER]: [52, 96, 138], [T.LAKE]: [40, 78, 122], [T.DEEP]: [22, 47, 90], [T.FORD]: [122, 142, 138], [T.SAND]: [186, 166, 116], [T.MARSH]: [86, 94, 66], [T.REEDS]: [82, 122, 98] };
export const GOODS = { [K.TREE]: [48, 80, 36], [K.BERRY]: [190, 60, 80], [K.STONE]: [206, 202, 194], [K.SILVER]: [250, 200, 60], [K.FISH]: [186, 240, 248] };
const TURF = { desert: [198, 164, 104], steppe: [160, 146, 84], south: [138, 146, 72], jungle: [74, 116, 46], tropic: [92, 138, 54], marsh: [92, 108, 62], north: [108, 126, 88] };
const done = new Map(), queue = [], before = new Map() /* what a card showed last: it stays until the new picture is ready */; let busy = false;

function paint(M, N) {
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), im = g.createImageData(N, N), D = im.data, turf = TURF[M.air], H = M.height, W = N + 1, side = H && H.length === W * W ? W : N;
  for (let k = 0; k < N * N; k++) {
    const x = k % N, y = (k - x) / N, t = M.terrain[k]; let q = GOODS[M.nodeK[k]] || (turf && t <= T.MEADOW ? turf : GROUND[t]) || GROUND[0];
    const slope = H && x < N - 1 && y < N - 1 ? (H[y * side + x] - H[(y + 1) * side + x + 1]) : 0, l = 1 + Math.max(-0.35, Math.min(0.35, slope * 0.28));
    D[k * 4] = q[0] * l; D[k * 4 + 1] = q[1] * l; D[k * 4 + 2] = q[2] * l; D[k * 4 + 3] = 255;
  }
  g.putImageData(im, 0, 0); return { c, N, starts: M.starts };
}
function make(o) {
  if (o.land) { const L = o.land.terrain ? o.land : readLand(o.land).land; const s = paint(L, L.N); if (o.teams) s.starts = seated(L.starts, o.teams.length, o.teams, o.spots, o.seed).map((i) => L.starts[i]).slice(0, o.teams.length); return s; }
  const N = sizeFor(o.players, o.size), n = Math.max(1, Math.min(MOST, o.players)); return paint(generate(N, n, o.seed, o.map, o.teams, o.spots), N);
}
function draw(cv, s) {
  const g = cv.getContext('2d'), w = cv.width, h = cv.height, m = Math.min(w, h / 0.62) * 0.985, k = m / s.N / Math.SQRT2; g.clearRect(0, 0, w, h); g.save(); g.translate(w / 2, h / 2); g.scale(1, 0.62); g.rotate(Math.PI / 4); g.scale(k, k); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(s.c, -s.N / 2, -s.N / 2); g.lineWidth = s.N * 0.018; g.strokeStyle = '#4a3218'; g.strokeRect(-s.N / 2, -s.N / 2, s.N, s.N); g.restore();
  (s.starts || []).forEach((p, i) => { const x = (p.x - s.N / 2) * k, y = (p.y - s.N / 2) * k, X = w / 2 + (x - y) * Math.SQRT1_2, Y = h / 2 + (x + y) * Math.SQRT1_2 * 0.62, r = Math.max(3, w * 0.030); g.beginPath(); g.arc(X, Y, r, 0, 7); g.fillStyle = TEAM_CSS[i % 16]; g.fill(); g.lineWidth = Math.max(1, r * 0.35); g.strokeStyle = '#fff'; g.stroke(); });
}
function next() {      // one after another, so that the page stays quick
  const job = queue.shift(); if (!job) { busy = false; return; } busy = true;
  if (!job.cv.isConnected) { if (job.tries++ < 2) queue.push(job); setTimeout(next, 4); return; } /* nobody looks at it any more */
  let s = done.get(job.key); if (!s) { try { s = make(job.o); } catch { s = null; } if (s) { done.set(job.key, s); if (done.size > 90) done.delete(done.keys().next().value); } }
  if (s) { draw(job.cv, s); before.set(job.card, s); } setTimeout(next, 4);
}
/** A canvas w × h with the land on it. o: { map, seed, size, players } or { land }; teams: the side of every player, spots: 'teams' or 'random' */
export function sketch(o, w, h, first = false) {
  const r = Math.min(2, devicePixelRatio || 1), cv = document.createElement('canvas'), key = (o.land ? 'own ' + o.land.name + o.land.seed + (o.teams ? ' ' + o.seed : '') : [o.map, o.seed, o.size, o.players].join(' ')) + ' ' + (o.teams || '') + (o.spots || ''); cv.width = Math.round(w * r); cv.height = Math.round(h * r); cv.style.width = w + 'px'; cv.style.height = h + 'px'; cv.className = 'sketch';
  const s = done.get(key), card = (o.land ? 'own ' + o.land.name : o.map) + w; if (s) { draw(cv, s); before.set(card, s); } else { if (before.has(card)) draw(cv, before.get(card)); queue[first ? 'unshift' : 'push']({ cv, o, key, card, tries: 0 }); if (queue.length > 80) queue.splice(0, queue.length - 80); if (!busy) { busy = true; setTimeout(next, 30); } } return cv;
}
