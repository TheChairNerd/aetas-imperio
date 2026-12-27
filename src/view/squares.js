// The plots buildings take, drawn on the ground under them as tiles one can count: a gold edge, a thin line between the tiles.
import * as THREE from 'three/webgpu';

/** faint = only a dashed line round it, for a place that is still free. things: { x, y the middle, w, d in tiles, wet: on the water, lift: stands on a slab that high, open: there is a shaft, so only the edge }; high(x, y) is the ground there. */
export function squares(things, high, faint = false) {
  const pots = { fill: [], dark: [], gold: [], pale: [] }, bar = (to, x0, z0, x1, z1, y) => to.push(x0, y, z0, x0, y, z1, x1, y, z1, x0, y, z0, x1, y, z1, x1, y, z0);
  for (const t of things) {
    const x = t.x - t.w / 2, z = t.y - t.d / 2, X = x + t.w, Z = z + t.d, y = t.wet ? 0.05 : Math.max(0, high(t.x, t.y)) + (t.lift || 0.075);
    if (faint) { const dash = (a, b, f) => { const n = Math.round((b - a) / 0.5), u = (b - a) / n; for (let i = 0; i < n; i++) f(a + (i + 0.2) * u, a + (i + 0.8) * u); }; for (const q of [z, Z]) dash(x, X, (a, b) => bar(pots.pale, a, q - 0.035, b, q + 0.035, y)); for (const q of [x, X]) dash(z, Z, (a, b) => bar(pots.pale, q - 0.035, a, q + 0.035, b, y)); continue; }
    const edge = (to, a, b, v) => { bar(to, x - b, z - b, X + b, z - a, v); bar(to, x - b, Z + a, X + b, Z + b, v); bar(to, x - b, z - a, x - a, Z + a, v); bar(to, X + a, z - a, X + b, Z + a, v); };
    if (!t.open) bar(pots.fill, x, z, X, Z, y - 0.012); edge(pots.dark, 0, 0.115, y); edge(pots.gold, 0.02, 0.085, y + 0.01); if (t.open) continue;
    for (let i = 1; i < t.w; i++) bar(pots.dark, x + i - 0.028, z, x + i + 0.028, Z, y);
    for (let i = 1; i < t.d; i++) bar(pots.dark, x, z + i - 0.028, X, z + i + 0.028, y);
  }
  const g = new THREE.Group();
  [['fill', '#f4e3b0', 0.2], ['dark', '#22160a', 0.72], ['gold', '#ffcf4a', 1], ['pale', '#fff1c9', 0.62]].forEach(([k, color, opacity], i) => {
    if (!pots[k].length) return;
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pots[k], 3));
    const m = new THREE.Mesh(q, new THREE.MeshBasicMaterial({ color, opacity, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.renderOrder = 1 + i * 0.1; m.frustumCulled = false; g.add(m);
  });
  return g;
}
