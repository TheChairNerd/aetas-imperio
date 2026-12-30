// The last touch on every picture. A curve like the one of a photographer: shadows keep their detail and lean to blue, light places lean to warm. And a
// slight glow round everything bright: the picture is made smaller step by step, only its bright part, and laid over itself again, soft and wide.
// The curve costs nothing (it is part of the tone mapping, which every picture goes through); the glow is left out on the lowest quality.
// And, for whoever likes it, the look of a macro photograph: sharp across the middle, softer and softer to the top and the bottom, so that the land looks
// like a model on a table (tilt-shift). It works on a picture of half the size, and only where something is to be soft.
import * as THREE from 'three/webgpu';
import { Fn, uniform, texture, uv, vec2, vec3, vec4, float, mix, smoothstep, max, If, acesFilmicToneMapping } from 'three/tsl';

/** What can be set: how blue the shadows are, how far they are lifted, how warm the light is, how strong the glow is and from which brightness on. */
export const LOOK = { cool: uniform(0.38), lift: uniform(0.042), warm: uniform(0.05), glow: uniform(0.30), from: uniform(0.60), haze: uniform(0.05), /** How soft top and bottom are: 0 = not at all, 1 = a model on a table; from how far off the middle on; how wide a dot gets there, in heights of the picture. */ macro: uniform(0), calm: uniform(0.15), blur: uniform(0.0115) };
const luma = (c) => c.dot(vec3(0.2126, 0.7152, 0.0722));

/** The curve, laid over the film curve of three.js (ACES). Works in the brightness the eye sees. */
export const graded = Fn(([color, exposure]) => {
  const s = acesFilmicToneMapping(color, exposure).max(0).pow(vec3(1 / 2.2)).toVar(), l = luma(s).toVar(), dark = smoothstep(0.52, 0.06, l), there = smoothstep(0.03, 0.17, l); /* land nobody has seen stays black */
  s.assign(mix(s, vec3(l).mul(vec3(0.84, 0.98, 1.34)), dark.mul(LOOK.cool).mul(there))); s.addAssign(vec3(0.55, 0.95, 1.75).mul(dark.mul(there).mul(LOOK.lift)));
  const light = smoothstep(0.42, 0.95, l); s.mulAssign(mix(vec3(1), vec3(1.02, 1.0, float(1).sub(LOOK.warm.mul(1.5))), light));
  return s.clamp().pow(vec3(2.2));
});

/** How soft a place on the screen is, 0..1. */
const softness = (at) => smoothstep(LOOK.calm, 0.52, at.y.sub(0.5).abs()).mul(LOOK.macro);

/** stage.show(scene, camera, much, macro): draws a picture and finishes it. much: how strong the glow is there; a street full of lamps needs less. macro: how much of a model
 *  on a table it is, 0..1. */
export function createFinish(renderer, Q) {
  renderer.library.addToneMapping(graded, THREE.CustomToneMapping); renderer.toneMapping = THREE.CustomToneMapping;
  // A match in the simplest graphics finishes its colours by itself (flat.js): nothing is left to do, and it is drawn straight on the screen.
  const straight = (scene) => { if (!Q.flat) return; const on = !!scene.userData.flat; renderer.toneMapping = on ? THREE.NoToneMapping : THREE.CustomToneMapping; renderer.outputColorSpace = on ? THREE.LinearSRGBColorSpace : THREE.SRGBColorSpace; };
  const plain = { show(scene, camera) { straight(scene); renderer.render(scene, camera); }, ready: (scene, camera) => { straight(scene); return renderer.compileAsync(scene, camera); }, fit() {} }; if (Q.level === 'low' || !Q.glow) return plain;
  const make = (samples = 0, depth = false) => { const t = new THREE.RenderTarget(4, 4, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, colorSpace: THREE.LinearSRGBColorSpace, samples, depthBuffer: depth, resolveDepthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); return t; };
  const full = make(Q.msaa ? 4 : 0, true), STEPS = 5, small = Array.from({ length: STEPS }, () => make()), wide = Array.from({ length: STEPS - 1 }, () => make()), texel = [full, ...small].map(() => uniform(new THREE.Vector2())), pass = (node) => { const m = new THREE.NodeMaterial(); m.fragmentNode = node; m.depthTest = m.depthWrite = false; return new THREE.QuadMesh(m); };
  // The first step takes sixteen dots together and keeps what is bright; single sparks count for little, so that nothing flickers.
  const bright = Fn(() => { const at = uv(), t = texel[0], sum = vec4(0).toVar(); for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const c = texture(full.texture, at.add(vec2(x, y).mul(t))).rgb.min(vec3(24)), w = float(1).div(luma(c).add(1)); sum.addAssign(vec4(c.mul(w), w)); } const c = sum.rgb.div(sum.a), l = max(max(c.r, c.g), c.b); return vec4(c.mul(smoothstep(LOOK.from, LOOK.from.mul(3.2), l).add(LOOK.haze)), 1); });
  const down = (from, t) => Fn(() => { const at = uv(), c = texture(from.texture, at).mul(4).toVar(); for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) c.addAssign(texture(from.texture, at.add(vec2(x, y).mul(t)))); return c.div(8); });
  const up = (from, t, own) => Fn(() => { const at = uv(), c = vec4(0).toVar(); for (const [x, y, w] of [[-2, 0, 1], [2, 0, 1], [0, -2, 1], [0, 2, 1], [-1, -1, 2], [1, -1, 2], [-1, 1, 2], [1, 1, 2]]) c.addAssign(texture(from.texture, at.add(vec2(x, y).mul(t).mul(0.5))).mul(w)); return c.div(12).add(texture(own.texture, at)); });
  const jobs = [[pass(bright()), small[0]]]; for (let i = 1; i < STEPS; i++) jobs.push([pass(down(small[i - 1], texel[i])()), small[i]]); for (let i = STEPS - 2; i >= 0; i--) jobs.push([pass(up(i === STEPS - 2 ? small[STEPS - 1] : wide[i + 1], texel[i + 2], small[i])()), wide[i]]);
  const strong = uniform(1), last = new THREE.RenderPipeline(renderer, Fn(() => { const c = texture(full.texture, uv()), g = texture(wide[0].texture, uv()); return vec4(c.rgb.add(g.rgb.mul(LOOK.glow).mul(strong)), 1); })()), size = new THREE.Vector2();
  // The macro look. First the picture at half its size; then every dot becomes a small disc, as in a lens, and bright dots stay bright in it.
  let lens = null; const makeLens = () => {
    const half = make(), soft = make(), shape = uniform(1), t = texel[0], RAYS = 18, DISC = Array.from({ length: RAYS }, (_, i) => { const r = Math.sqrt((i + 0.7) / RAYS), a = i * 2.39996; return [Math.cos(a) * r, Math.sin(a) * r]; });
    const shrink = pass(Fn(() => { const at = uv(), c = vec4(0).toVar(); for (const [x, y] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) c.addAssign(texture(full.texture, at.add(vec2(x, y).mul(t))).min(vec4(12))); return c.div(4); })()), disc = pass(Fn(() => { const at = uv(), much = softness(at).toVar(), c = texture(half.texture, at).toVar();
      If(much.greaterThan(0.02), () => { const r = vec2(LOOK.blur.div(shape), LOOK.blur).mul(much).toVar(), sum = vec4(c.rgb, 1).toVar(); for (const [x, y] of DISC) { const s = texture(half.texture, at.add(vec2(x, y).mul(r))).level(0).rgb, w = luma(s).mul(1.6).add(0.5); sum.addAssign(vec4(s.mul(w), w)); } c.assign(vec4(sum.rgb.div(sum.a), 1)); }); return c; })());
    const end = new THREE.RenderPipeline(renderer, Fn(() => { const at = uv(), g = texture(wide[0].texture, at), much = softness(at).toVar(), c = texture(full.texture, at).rgb.toVar(); If(much.greaterThan(0.02), () => { const s = vec3(0).toVar(); for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) s.addAssign(texture(soft.texture, at.add(vec2(x, y).mul(t))).level(0).rgb); c.assign(mix(c, s.div(4), smoothstep(0.02, 0.30, much))); }); c.addAssign(g.rgb.mul(LOOK.glow).mul(strong)); /* models are painted a little brighter than the world */ c.assign(max(mix(vec3(luma(c)), c, LOOK.macro.mul(0.13).add(1)), vec3(0))); return vec4(c, 1); })());
    return { jobs: [[shrink, half], [disc, soft]], end, fit(w, h) { half.setSize(Math.ceil(w / 2), Math.ceil(h / 2)); soft.setSize(Math.ceil(w / 2), Math.ceil(h / 2)); shape.value = w / h; } };
  };
  const draw = (list) => { for (const [quad, to] of list) { renderer.setRenderTarget(to); quad.render(renderer); } };
  return {
    fit() { renderer.getDrawingBufferSize(size); const w = Math.max(16, size.x), h = Math.max(16, size.y); full.setSize(w, h); texel[0].value.set(1 / w, 1 / h); for (let i = 0; i < STEPS; i++) { const a = Math.max(1, Math.round(w / (4 << i))), b = Math.max(1, Math.round(h / (4 << i))); small[i].setSize(a, b); if (wide[i]) wide[i].setSize(a, b); texel[i + 1].value.set(1 / a, 1 / b); } lens?.fit(w, h); },
    /** Prepares everything a scene is painted with, many things at the same time, and draws nothing. */
    ready(scene, camera) { renderer.setRenderTarget(full); const p = renderer.compileAsync(scene, camera); renderer.setRenderTarget(null); return p; },
    show(scene, camera, much = 1, macro = 0) { strong.value = much; LOOK.macro.value = macro; const like = macro > 0.02; if (like && !lens) { lens = makeLens(); lens.fit(full.width, full.height); }
      const tone = renderer.toneMapping, auto = renderer.shadowMap.autoUpdate; renderer.setRenderTarget(full); renderer.render(scene, camera); draw(jobs); if (like) draw(lens.jobs); renderer.setRenderTarget(null); renderer.toneMapping = tone; renderer.shadowMap.autoUpdate = auto; (like ? lens.end : last).render();
    },
  };
}
