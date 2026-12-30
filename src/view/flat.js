// The simplest pictures of all, for phones that are weak or hot. Nothing is shaded dot by dot: how light a thing is gets worked out at its corners only, there are no reliefs, no
// shadows and no gloss. And the ground, the heaviest of all because it fills the screen, is painted once into one picture seen from above; what changes is painted again, a square at a time.
import * as THREE from 'three/webgpu';
import { uniform, varying, vec3, vec4, mix, clamp, float, normalize, diffuseColor, modelNormalMatrix, normalLocal, texture } from 'three/tsl';

const SUNWARD = new THREE.Vector3(-0.55, 0.78, 0.36).normalize();
/** The light of the match: view.js keeps it up to date. */
export const DAY = { sun: uniform(new THREE.Color(1, 0.9, 0.7)), sky: uniform(new THREE.Color(0.35, 0.4, 0.45)) };
/** Which way a corner looks, in the world. */
export const outward = normalize(modelNormalMatrix.mul(normalLocal));
/** How much light falls on a corner that looks that way: the sun, the sky above and what the ground throws back. */
export const daylight = (N) => { const v = vec3(N).toVar(); return varying(DAY.sun.mul(v.dot(vec3(SUNWARD.x, SUNWARD.y, SUNWARD.z)).max(0)).add(DAY.sky.mul(mix(vec3(0.485, 0.249, 0.108), vec3(1), v.y.mul(0.5).add(0.5))))); };

/** The curve of finish.js in a few sums: film, the eye's way of seeing, shadows that lean to blue. Every thing does it for itself, so that the picture can go straight to the screen: the
 *  detour over a second, finer picture costs a phone more than all the rest. */
export const finished = (c) => {
  const v = vec3(c).mul(1.12 / 0.6), y = v.mul(v.add(0.0246)).div(v.mul(v.mul(0.9837).add(0.433)).add(0.2381)).min(1), s = y.sqrt().toVar(), r = s.mul(float(1.10).sub(s.mul(0.10))).toVar(), l = r.dot(vec3(0.2126, 0.7152, 0.0722)).toVar(), dark = clamp(float(0.52).sub(l).mul(2.2), 0, 1).mul(clamp(l.mul(7).sub(0.2), 0, 1));
  return mix(mix(r, vec3(l), 0.10), l.mul(vec3(0.84, 0.98, 1.34)), dark.mul(0.38)).add(vec3(0.023, 0.040, 0.0735).mul(dark));
};
let done = false;
/** From now on everything in a match that would take light takes it at its corners. A material may bring its own (`daylight`). The street of the menus, with its lamps, stays as it is. */
export function unshaded() {
  if (done) return; done = true; const out = THREE.NodeMaterial.prototype.setupOutput; THREE.NodeMaterial.prototype.setupOutput = function (builder, node) { const c = out.call(this, builder, node); return builder.scene?.userData.flat && !this.raw ? vec4(finished(c.rgb), c.a) : c; };
  const own = THREE.NodeMaterial.prototype.setupLighting, usual = daylight(outward);
  for (const M of [THREE.MeshStandardNodeMaterial, THREE.MeshLambertNodeMaterial, THREE.MeshPhongNodeMaterial]) M.prototype.setupLighting = function (builder) {
    if (!builder.scene?.userData.flat) return own.call(this, builder); const c = diffuseColor.rgb.mul(this.daylight || usual); return this.emissiveNode ? c.add(vec3(this.emissiveNode)) : c;
  };
}

/** Only what is painted on the ground is on this layer: the ground itself and the yards of the buildings. Their materials are `raw`: no curve is laid over them. */
export const PAINTED = 5;
const SQUARE = 16;
/** The picture of the ground from above. N: how wide the land is. Colours are kept as their roots, so that dark ones do not fall into steps. */
export function groundPicture(N) {
  const fine = N <= 120 ? 10 : N <= 180 ? 8 : 6, size = N * fine, T = new THREE.RenderTarget(size, size, { depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }), eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200), across = Math.ceil(N / SQUARE), old = new Uint8Array(across * across).fill(1), clear = new THREE.Color(); eye.layers.set(PAINTED); eye.up.set(0, 0, -1); T.scissorTest = true; let many = old.length, season = NaN;
  function paint(renderer, scene, i, j) {
    const x = i * SQUARE, z = j * SQUARE, w = Math.min(SQUARE, N - x), h = Math.min(SQUARE, N - z); eye.left = -w / 2; eye.right = w / 2; eye.top = h / 2; eye.bottom = -h / 2; eye.position.set(x + w / 2, 60, z + h / 2); eye.lookAt(x + w / 2, 0, z + h / 2); eye.updateProjectionMatrix(); eye.updateMatrixWorld(); T.viewport.set(x * fine, z * fine, w * fine, h * fine); T.scissor.copy(T.viewport); renderer.render(scene, eye);
  }
  return {
    texture: T.texture, /** The colour of the ground at a place. */ at: (p) => { const c = texture(T.texture, p.div(N)).rgb; return c.mul(c); },
    /** The ground between these tiles has changed. */
    stale(x0 = 0, y0 = 0, x1 = N, y1 = N) { for (let j = Math.max(0, Math.floor((y0 - 1) / SQUARE)); j < across && j * SQUARE <= y1 + 1; j++) for (let i = Math.max(0, Math.floor((x0 - 1) / SQUARE)); i < across && i * SQUARE <= x1 + 1; i++) if (!old[j * across + i]) { old[j * across + i] = 1; many++; } },
    /** Before the picture itself: paints again what has changed, nearest to the eye first. most: how many squares at once. now: a number that says how the season looks. */
    paint(renderer, scene, x, z, now, most = 1) {
      if (!(Math.abs(now - season) < 0.03)) { season = now; this.stale(); } if (!many) return; const target = renderer.getRenderTarget(), auto = renderer.autoClear, back = scene.background; renderer.getClearColor(clear); const alpha = renderer.getClearAlpha(); renderer.autoClear = false; scene.background = null; renderer.setRenderTarget(T);
      for (; most > 0 && many; most--) { let best = -1, near = 1e9; for (let k = 0; k < old.length; k++) if (old[k]) { const d = Math.hypot((k % across + 0.5) * SQUARE - x, ((k / across | 0) + 0.5) * SQUARE - z); if (d < near) { near = d; best = k; } } old[best] = 0; many--; paint(renderer, scene, best % across, best / across | 0); }
      renderer.setRenderTarget(target); renderer.autoClear = auto; scene.background = back; renderer.setClearColor(clear, alpha);
    },
    dispose() { T.dispose(); },
  };
}
