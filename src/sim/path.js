// Ways across the land. One field of distances serves everybody going to the same place.
// Only the simulation may ask for fields: what is remembered here is part of the match and must be the same on every device.
import { T, abyss } from './map.js';
const DX = [1, 0, -1, 0, 1, -1, -1, 1], DY = [0, 1, 0, -1, 1, 1, -1, -1], COST = [10, 10, 10, 10, 14, 14, 14, 14], FAR = 1e9, KEEP = 220;

export function createPaths(S) {
  const N = S.N, SEA = 50, SKY = 60, cache = new Map(), ring = Array.from({ length: 16 }, () => []), cost = new Int32Array(N * N), mark = new Int32Array(N * N); let seen = -1, round = 0;
  function open(x, y, team) {
    if (x < 0 || y < 0 || x >= N || y >= N) return false; if (team === SKY) return true; const i = y * N + x, t = S.terrain[i];
    if (team === SEA) return (abyss(t) || ((t === T.RIVER || t === T.REEDS) && !S.frozen)) && !S.nodeK[i] && !S.solid[i];
    if (t === T.ROCK || abyss(t) || (t === T.RIVER && !S.frozen) || S.nodeK[i]) return false; const s = S.solid[i]; return s === 0 || s === 2 + team;
  }
  /** A field grows outwards from its goal, ring by ring, and only as far as somebody asks: most ways are short, and the land is wide. */
  const spare = []; function begin(x, y, w, h) {
    const F = spare.pop() || { D: new Int32Array(N * N), ring: Array.from({ length: 16 }, () => []), c: 0, left: 0, loose: 0 }; F.D.fill(FAR); for (const b of F.ring) b.length = 0; F.c = F.left = 0; F.loose = S.loose;
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (i >= 0 && j >= 0 && i < N && j < N) { F.D[j * N + i] = 0; F.ring[0].push(j * N + i); F.left++; } return F;
  }
  /** One ring more: afterwards every distance below F.c is final. */
  function widen(F, team) {
    const { D, ring: R } = F, c = F.c++, b = R[c & 15]; if (!b.length) return; const now = b.splice(0); F.left -= now.length;
    for (const i of now) {
      if (D[i] !== c) continue; const px = i % N, py = (i - px) / N;
      for (let k = 0; k < 8; k++) {
        const nx = px + DX[k], ny = py + DY[k]; if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue; const n = ny * N + nx, v = c + COST[k]; if (v >= D[n] || !open(nx, ny, team) || (k > 3 && (!open(px, ny, team) || !open(nx, py, team)))) continue;
        D[n] = v; R[v & 15].push(n); F.left++;
      }
    }
  }
  /** again: somebody stands on ground this field takes for closed. If trees were felled or houses fell since it was made, it is made anew. */
  function made(team, x, y, w, h, again) {
    if (seen !== S.ver) { for (const F of cache.values()) if (!F.lent && spare.length < 24) spare.push(F); cache.clear(); seen = S.ver; }
    const key = (((y * N + x) * 8 + w) * 8 + h) * 128 + team; let F = cache.get(key); if (F && !(again && F.loose !== S.loose)) return F;
    if (!F && cache.size >= KEEP) cache.delete(cache.keys().next().value); F = begin(x, y, w, h); cache.set(key, F); return F;
  }
  /** The distances from everywhere to that patch of ground. */
  function field(team, x, y, w, h) { const F = made(team, x, y, w, h, false); F.lent = true; /* whoever asked may still be reading it when the land has changed */ while (F.left > 0) widen(F, team); return F.D; }
  /** Can one walk from that patch to a tile? Answers with a function for asking about many of them. */
  function reach(team, x, y, w, h) { const F = made(team, x, y, w, h, false); F.lent = true; return (i, j) => { if (!open(i, j, team)) return false; const k = j * N + i; while (F.left > 0 && F.D[k] >= F.c) widen(F, team); return F.D[k] < FAR; }; }
  /** The next point on the way from (ux, uy) to that patch, or null when there is none. The field grows until it has reached whoever asks. */
  function next(team, x, y, w, h, ux, uy, again = false) {
    const F = made(team, x, y, w, h, again), D = F.D, cx = Math.floor(ux), cy = Math.floor(uy), i = cy * N + cx;
    if (open(cx, cy, team)) while (F.left > 0 && D[i] >= F.c) widen(F, team);
    else { const out = () => { for (let k = 0; k < 8; k++) { const nx = cx + DX[k], ny = cy + DY[k]; if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue; const v = D[ny * N + nx]; if (v >= F.c || (v !== 0 && !open(nx, ny, team)) || (k > 3 && (!open(cx, ny, team) || !open(nx, cy, team)))) continue; return true; } return false; }; while (F.left > 0 && !out()) widen(F, team); }
    return ahead(D, ux, uy, team);
  }
  /** Walks outwards from a tile, not farther than `far` (ten to a tile). see(i, d) hears of every tree, bush or shoal that can be touched on the way, the nearest first, and says how far it is still worth going. */
  function around(team, x, y, far, see) {
    const s = y * N + x; if (x < 0 || y < 0 || x >= N || y >= N) return; round++; cost[s] = 0; mark[s] = round; ring[0].push(s); let left = 1;
    for (let c = 0; left > 0; c++) {
      const b = ring[c & 15]; if (!b.length) continue; const now = b.splice(0); left -= now.length;
      for (const i of now) {
        if (c > far || cost[i] !== c) continue; const px = i % N, py = (i - px) / N;
        for (let k = 0; k < 8; k++) {
          const nx = px + DX[k], ny = py + DY[k]; if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue; const n = ny * N + nx; if (S.nodeK[n]) { if (k < 4) far = Math.min(far, see(n, c)); continue; }
          if (!open(nx, ny, team) || (k > 3 && (!open(px, ny, team) || !open(nx, py, team)))) continue; const v = c + COST[k]; if (v > far || (mark[n] === round && cost[n] <= v)) continue; mark[n] = round; cost[n] = v; ring[v & 15].push(n); left++;
        }
      }
    }
  }
  /** Is the straight line free? */
  function clear(x0, y0, x1, y1, team) {
    const dx = x1 - x0, dy = y1 - y0, n = Math.ceil(Math.sqrt(dx * dx + dy * dy) / 0.3); for (let i = 1; i <= n; i++) if (!open(Math.floor(x0 + dx * i / n), Math.floor(y0 + dy * i / n), team)) return false; return true;
  }
  /** The next point to walk to, or null when there is no way. */
  function ahead(D, x, y, team) {
    let cx = Math.floor(x), cy = Math.floor(y), out = null;
    for (let s = 0; s < 6; s++) {
      let best = s ? D[cy * N + cx] : (open(cx, cy, team) ? D[cy * N + cx] : FAR), bx = -1, by = -1;
      for (let k = 0; k < 8; k++) { const nx = cx + DX[k], ny = cy + DY[k]; if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue; const v = D[ny * N + nx]; if (v >= best) continue; if (v !== 0 && !open(nx, ny, team)) continue; if (k > 3 && (!open(cx, ny, team) || !open(nx, cy, team))) continue; best = v; bx = nx; by = ny; }
      if (bx < 0) break; if (s && !clear(x, y, bx + 0.5, by + 0.5, team)) break; out = [bx + 0.5, by + 0.5]; cx = bx; cy = by; if (best === 0) break;
    }
    return out;
  }
  return { open, field, reach, next, around, clear, ahead, /** The land is another one from one moment to the next. */ forget() { seen = -1; } };
}
