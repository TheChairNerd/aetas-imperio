// How much air there is round every part of a building: a small box of cells, each of which knows how much sky it sees and how close other things stand.
// The painter asks it at every point: that gives the soft shade under eaves, behind towers and in corners, and tells where rain cannot reach,
// where dirt gathers and where edges are rubbed bare. No unwrapping, no pictures per building.
const { min, max, floor, ceil, round, hypot, abs } = Math;
/** made.solid = triangles (pos, tris). Gives { size: [x, y, z], lo, step, data: two bytes a cell (sky, room) }. */
export function airOf(pos, tris, { most = 44, least = 0.075, high = 40, side = 0.45 } = {}) {
  const lo = [9, 0, 9], hi = [-9, 0, -9]; for (let i = 0; i < tris * 9; i += 3) for (let k = 0; k < 3; k++) { lo[k] = min(lo[k], pos[i + k]); hi[k] = max(hi[k], pos[i + k]); } if (!tris) { lo[0] = lo[2] = -0.5; hi[0] = hi[2] = 0.5; }
  lo[0] -= side; lo[2] -= side; hi[0] += side; hi[2] += side; hi[1] += 0.25; lo[1] = max(-0.6, min(0, lo[1])); const step = max(least, (hi[0] - lo[0]) / most, (hi[2] - lo[2]) / most, (hi[1] - lo[1]) / high), X = ceil((hi[0] - lo[0]) / step), Y = ceil((hi[1] - lo[1]) / step), Z = ceil((hi[2] - lo[2]) / step), n = X * Y * Z, full = new Uint8Array(n), row = X, slab = X * Y;
  // ── which cells hold something ──
  const cell = (v, k, m) => min(m - 1, max(0, floor((v - lo[k]) / step)));
  for (let t = 0; t < tris; t++) {
    const o = t * 9, ax = pos[o], ay = pos[o + 1], az = pos[o + 2], ux = pos[o + 3] - ax, uy = pos[o + 4] - ay, uz = pos[o + 5] - az, vx = pos[o + 6] - ax, vy = pos[o + 7] - ay, vz = pos[o + 8] - az, a = max(1, ceil(hypot(ux, uy, uz) / step * 1.4)), b = max(1, ceil(hypot(vx, vy, vz) / step * 1.4)), m = max(a, b);
    if (max(ay, ay + uy, ay + vy) < 0.09) continue; // what lies flat on the ground shades nothing
    for (let i = 0; i <= a; i++) for (let j = 0; j <= b; j++) { let p = i / a, q = j / b; if (p + q > 1 + 0.5 / m) continue; full[cell(az + uz * p + vz * q, 2, Z) * slab + cell(ay + uy * p + vy * q, 1, Y) * row + cell(ax + ux * p + vx * q, 0, X)] = 1; }
  }
  // ── light and room, passed on from cell to cell in every direction ──
  const sky = new Float32Array(n), room = new Float32Array(n), far = new Float32Array(n), near = new Float32Array(n), ground = round(-lo[1] / step); let allSky = 0, allRoom = 0;
  for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
    if (!dx && !dy && !dz) continue; const l = hypot(dx, dy, dz), w = dy > 0 ? (l < 1.1 ? 1.5 : 1) : dy ? 0 : 0.28, r = 1 / l, keep = 0.74 ** l, d = dz * slab + dy * row + dx; allSky += w; allRoom += r;
    for (let k = 0; k < Z; k++) { const z = dz > 0 ? Z - 1 - k : k, z2 = z + dz; for (let j = 0; j < Y; j++) { const y = dy > 0 ? Y - 1 - j : j, y2 = y + dy, base = z * slab + y * row, out = z2 < 0 || z2 >= Z || y2 >= Y, down = y2 < 0 || (dy < 0 && y2 < ground); for (let i = 0; i < X; i++) { const x = dx > 0 ? X - 1 - i : i, x2 = x + dx, c = base + x; let f, q; if (down) { f = 0; q = 1; } else if (out || x2 < 0 || x2 >= X) { f = 1; q = 0; } else if (full[c + d]) { f = 0; q = 1; } else { f = w ? far[c + d] : 0; q = near[c + d] * keep; } far[c] = f; near[c] = q; sky[c] += f * w; room[c] += q * r; } } }
  }
  for (let c = 0; c < n; c++) { sky[c] /= allSky; room[c] = 1 - room[c] / allRoom; }
  // ── a full cell takes what the cells beside it have, so that nothing dark bleeds through a wall; then all of it is made soft ──
  const soft = (a, dry) => { const o = new Float32Array(n); for (let z = 0; z < Z; z++) for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) { const c = z * slab + y * row + x; if (dry && !full[c]) { o[c] = a[c]; continue; } let s = 0, m = 0; for (let k = -1; k <= 1; k++) { const zz = z + k; if (zz < 0 || zz >= Z) continue; for (let j = -1; j <= 1; j++) { const yy = y + j; if (yy < 0 || yy >= Y) continue; for (let i = -1; i <= 1; i++) { const xx = x + i; if (xx < 0 || xx >= X) continue; const e = zz * slab + yy * row + xx; if (dry && full[e]) continue; const g = dry ? 1 : (2 - abs(i)) * (2 - abs(j)) * (2 - abs(k)); s += a[e] * g; m += g; } } } o[c] = m ? s / m : 0; } return o; };
  const a = soft(soft(sky, true), false), b = soft(room, true), data = new Uint8Array(n * 2); for (let c = 0; c < n; c++) { data[c * 2] = round(255 * min(1, max(0, a[c]))); data[c * 2 + 1] = round(255 * min(1, max(0, b[c]))); }
  return { size: [X, Y, Z], lo, step, data };
}
