// Ways across the land. One field of distances serves everybody going to the same place.
// Only the simulation may ask for fields: what is remembered here is part of the match and must be the same on every device.
import { T } from './map.js';
const DX = [1, 0, -1, 0, 1, -1, -1, 1], DY = [0, 1, 0, -1, 1, 1, -1, -1], COST = [10, 10, 10, 10, 14, 14, 14, 14], FAR = 1e9, KEEP = 220;

export function createPaths(S) {
  const N = S.N, SEA = 50, SKY = 60, cache = new Map(), ring = Array.from({ length: 16 }, () => []); let seen = -1;
  function open(x, y, team) {
    if (x < 0 || y < 0 || x >= N || y >= N) return false; if (team === SKY) return true; const i = y * N + x, t = S.terrain[i];
    if (team === SEA) return (t === T.LAKE || (t === T.RIVER && !S.frozen)) && !S.nodeK[i] && !S.solid[i];
    if (t === T.ROCK || t === T.LAKE || (t === T.RIVER && !S.frozen) || S.nodeK[i]) return false; const s = S.solid[i]; return s === 0 || s === 2 + team;
  }
  function field(team, x, y, w, h) {
    if (seen !== S.ver) { cache.clear(); seen = S.ver; }
    const key = (((y * N + x) * 8 + w) * 8 + h) * 128 + team; let D = cache.get(key); if (D) return D;
    if (cache.size >= KEEP) cache.delete(cache.keys().next().value);
    D = new Int32Array(N * N).fill(FAR); let left = 0;
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (i >= 0 && j >= 0 && i < N && j < N) { D[j * N + i] = 0; ring[0].push(j * N + i); left++; }
    for (let c = 0; left > 0; c++) {
      const b = ring[c & 15]; if (!b.length) continue; const now = b.splice(0); left -= now.length;
      for (const i of now) {
        if (D[i] !== c) continue; const px = i % N, py = (i - px) / N;
        for (let k = 0; k < 8; k++) {
          const nx = px + DX[k], ny = py + DY[k]; if (!open(nx, ny, team)) continue; if (k > 3 && (!open(px, ny, team) || !open(nx, py, team))) continue;
          const n = ny * N + nx, v = c + COST[k]; if (v < D[n]) { D[n] = v; ring[v & 15].push(n); left++; }
        }
      }
    }
    cache.set(key, D); return D;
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
  return { open, field, clear, ahead };
}
