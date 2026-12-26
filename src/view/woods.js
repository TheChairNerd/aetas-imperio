// The woods: thirty trees grown leaf by leaf, photographed with the light on them, and stood up again as reliefs.
// One photograph with its depth is enough for one way of looking: a small curved sheet that carries it has the right shape, light and shadow from there. When the
// camera turns, all sheets turn with it, and at every eighth of a round the photographs taken from that side take over (textures.js: woodsFrom).
import * as THREE from 'three/webgpu';
import { Fn, attribute, texture, uniform, uniformArray, varying, positionWorld, cameraViewMatrix, vec2, vec3, vec4, float, int, mix, smoothstep, step, sin, cos, max, clamp, dot, length, log2, dFdx, dFdy } from 'three/tsl';
import { TEX, woodsFrom } from './textures.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), EIGHTH = Math.PI / 4, lookOf = (yaw) => V(Math.sin(yaw) * Math.cos(0.78), Math.sin(0.78), Math.cos(yaw) * Math.cos(0.78)), LOOK = lookOf(EIGHTH), SUN = V(-0.55, 0.78, 0.36).normalize(), across = (d) => V(0, 1, 0).cross(d).normalize(), upward = (d) => d.clone().cross(across(d)).normalize(), node = (v) => vec3(v.x, v.y, v.z);
/** How each kind turns in autumn: two colours to choose between, and how early it starts. */
const TURN = { oak: ['#cf8f2e', '#b0701f', 0.42], beech: ['#dc8424', '#c4661a', 0.25], maple: ['#d8431a', '#ee8a22', 0.05], ash: ['#e0b324', '#b9a62c', 0.12], birch: ['#f2c21c', '#e0a312', 0], poplar: ['#eab71f', '#d8a01a', 0.1], willow: ['#c9b62e', '#a9a436', 0.3], larch: ['#e8a020', '#d88a18', 0.35], bush: ['#c8781e', '#c79a2c', 0.3], reed: ['#c9ad6c', '#b89a58', 0.1] };
/** These turn with the year but keep what they carry; berries and evergreens do neither. */
const KEEPS = { reed: 1 };

/** What grows together. */
const STANDS = {
  oaks: { oak: 6, beech: 2, ash: 1.5, maple: 1, birch: 0.5 }, gold: { maple: 4, beech: 3, ash: 2, birch: 1.5, oak: 1.5 }, birches: { birch: 6, poplar: 1.2, larch: 1.5, spruce: 1.2, ash: 0.8 }, firs: { spruce: 6, fir: 3, larch: 1.6, birch: 0.7 }, pines: { scots: 6, spruce: 1.4, larch: 1, birch: 1.2 },
  oasis: { palm: 7, umbrella: 1.2, willow: 0.6 }, rain: { palm: 3, beech: 3, willow: 2, ash: 1.6, umbrella: 1.2, oak: 1 }, thorn: { umbrella: 4, scots: 1.4, oak: 1 }, bog: { willow: 5, birch: 2.4, poplar: 1.6, larch: 0.6 }, dry: { larch: 1.2, birch: 2, poplar: 2, scots: 1 }, south: { umbrella: 6, oak: 1.6, scots: 1.6, palm: 0.3 }, palms: { palm: 6, umbrella: 1 }, wet: { willow: 4, poplar: 1.6, ash: 1, birch: 1 },
};
const LANDS = { openmarch: ['oaks', 'gold', 'birches', 'oaks'], twinbanks: ['oaks', 'gold', 'firs', 'birches'], longshore: ['south', 'south', 'oaks', 'pines'], highpass: ['firs', 'pines', 'birches', 'firs'], meres: ['birches', 'gold', 'oaks', 'pines'], deepwood: ['oaks', 'firs', 'gold', 'firs'], sounds: ['pines', 'birches', 'firs', 'pines'], '': ['oaks', 'gold', 'firs', 'birches'] };
/** The same for whole kinds of air, where the land itself says nothing. */
const AIRS = { south: ['south', 'south', 'palms', 'pines'], desert: ['oasis', 'thorn', 'oasis', 'south'], steppe: ['dry', 'birches', 'dry', 'pines'], jungle: ['rain', 'palms', 'rain', 'rain'], marsh: ['bog', 'birches', 'bog', 'wet'], north: ['firs', 'pines', 'firs', 'birches'] };
const NAMES = {}; const named = (kind) => NAMES[kind] ||= Object.keys(TEX.woods.info.trees).filter((n) => n.replace(/\d+$/, '') === kind);
/** Which tree grows here: leading kinds change slowly over the land, willows seek the water, palms the sand. near: { water, sand } from 0 to 1, r: three chances */
export function whichTree(S, x, y, near, r) {
  const zones = LANDS[S.map] || AIRS[S.air] || LANDS[''], p = (S.seed || 0) % 97, v = 0.5 + 0.27 * Math.sin(x * 0.083 + p) + 0.27 * Math.cos(y * 0.071 + p * 1.7) + 0.12 * Math.sin((x + y) * 0.19 + p * 0.6), z = Math.min(zones.length - 1, Math.max(0, Math.floor((v + (r[0] - 0.5) * 0.22) * zones.length)));
  let stand = zones[z]; const south = S.air === 'south' || S.air === 'desert' || S.air === 'jungle'; if (near.sand && south && r[2] < near.sand * 0.85) stand = 'palms'; else if (near.water && !south && r[2] < near.water * 0.7 && stand !== 'firs') stand = 'wet';
  const mix = STANDS[stand]; let all = 0; for (const k in mix) all += mix[k]; let q = r[1] * all, kind = 'oak'; for (const k in mix) { kind = k; q -= mix[k]; if (q <= 0) break; } const list = named(kind); return { name: list[Math.floor(r[2] * 7919) % list.length], kind, blossom: !south && (kind === 'maple' || kind === 'ash') && (r[0] * 53) % 1 < 0.12 };
}

/** Everything the card must know of each photograph. */
function album() {
  const { info } = TEX.woods, cells = [], find = {}, tone = (c) => new THREE.Color(c); let ball = 0;
  for (const [name, t] of Object.entries(info.trees)) for (const what of ['full', 'wood']) { const v = t[what]; if (!v) continue; const kind = name.replace(/\d+$/, ''), turn = TURN[kind], sheds = what === 'full' && turn ? 1 : 0; find[name + (what === 'wood' ? '-wood' : '')] = v.cell; const A = turn ? tone(turn[0]) : tone('#000'), B = turn ? tone(turn[1]) : tone('#000'); cells[v.cell] = [[...v.look.at, v.look.w], [v.look.h, v.look.deep, (v.cell % info.cols) / info.cols, Math.floor(v.cell / info.cols) / info.rows], [...v.sun.at, v.sun.w], [v.sun.h, sheds, sheds && !KEEPS[kind] && t.wood ? 1 : 0, t.tall], [A.r, A.g, A.b, turn ? turn[2] : 0], [B.r, B.g, B.b, 0]]; ball = Math.max(ball, v.look.w); }
  return { info, find, lists: [0, 1, 2, 3, 4, 5].map((i) => cells.map((c) => new THREE.Vector4(...c[i]))) };
}

function material(C, book) {
  const { U, n, shade } = C, T = TEX.woods, { info } = book, [LA, LB, SA, SB, TA, TB] = book.lists.map((l) => uniformArray(l, 'vec4')), mat = new THREE.MeshLambertNodeMaterial({ alphaTest: 0.42, shadowSide: THREE.DoubleSide }), grid = vec2(info.cols, info.rows), pad = 0.75 / T.cell;
  const q = attribute('position', 'vec3'), put = attribute('iAt', 'vec4'), who = attribute('iWho', 'vec4'), more = attribute('iMore', 'vec4'), cell = int(who.x.add(0.5)), la = LA.element(cell), lb = LB.element(cell), sa = SA.element(cell), sb = SB.element(cell), ta = TA.element(cell), tb = TB.element(cell);
  const on = vec2(q.x.mul(0.5).add(0.5), float(0.5).sub(q.y.mul(0.5))), at = varying(lb.zw.add(clamp(on, pad, 1 - pad).div(grid))), deepTex = texture(T.light, lb.zw.add(clamp(on, 0.06, 0.94).div(grid))), relief = deepTex.level(Math.log2(T.cell / 9)).z.mul(1.7).sub(0.85);   // the big shape only: every leaf at its own depth would pull the picture into threads
  // Grown to size, moved by the wind, and tipped over when it is felled: always sideways to the eye.
  const way = { look: uniform(LOOK.clone()), right: uniform(across(LOOK)), up: uniform(upward(LOOK)), spin: uniform(new THREE.Vector2(1, 0)), yaw: uniform(new THREE.Vector2(Math.SQRT1_2, Math.SQRT1_2)) }, spun = (v) => { const p = vec3(v), c = way.spin.x, s = way.spin.y; return vec3(p.x.mul(c).add(p.z.mul(s)), p.y, p.z.mul(c).sub(p.x.mul(s))); };
  const own = put.x.mul(12.9).add(put.z.mul(7.3)), place = Fn(([v]) => { const p = v.mul(vec3(put.w, more.x, put.w)).toVar(), high = p.y.max(0), wind = sin(U.time.mul(1.3).add(own.mul(0.05))).mul(0.022).add(sin(U.time.mul(3.1).add(own.mul(0.13)).add(p.x.mul(2.1))).mul(0.011)).mul(high.min(2.4)); p.x.addAssign(wind); p.z.subAssign(wind.mul(0.8)); const C1 = way.yaw.x, S1 = way.yaw.y, side = p.x.mul(C1).sub(p.z.mul(S1)), deep = p.x.mul(S1).add(p.z.mul(C1)), c = cos(more.y), s = sin(more.y), a = side.mul(c).add(p.y.mul(s)), y = p.y.mul(c).sub(side.mul(s)); return put.xyz.add(vec3(a.mul(C1).add(deep.mul(S1)), y, deep.mul(C1).sub(a.mul(S1)))); });
  mat.positionNode = place(spun(la.xyz.add(way.right.mul(q.x.mul(la.w))).add(way.up.mul(q.y.mul(lb.x))).add(way.look.mul(relief.mul(lb.y).sub(who.w))))); mat.castShadowPositionNode = place(sa.xyz.add(node(across(SUN)).mul(q.x.mul(sa.w))).add(node(upward(SUN)).mul(q.y.mul(sb.x))));
  const pic = texture(T.colour, at), light = texture(T.light, at), id = varying(who.y.fract()), flowers = varying(step(1, who.y)), dense = varying(who.z), sheds = varying(sb.y), bares = varying(sb.z), low = varying(q.y.mul(0.5).add(0.5).mul(sb.w).mul(more.x)), reach = varying(lb.y.mul(put.w).add(0.35)), leaf = smoothstep(0.35, 0.65, light.w), sky0 = light.y.mul(light.y).mul(1.2), sun0 = light.x.mul(light.x).mul(1.5);
  const p = positionWorld, grain = n(p.xz.mul(0.9).add(p.y.mul(0.7))), gap = grain.r.mul(0.5).add(n(p.xy.mul(1.7)).g.mul(0.5)), rgb = pic.rgb, lum = dot(rgb, vec3(0.35, 0.55, 0.10));
  // The year: fresh in spring, some in blossom, every kind with its own autumn, then bare.
  const hue = mix(vec3(0.84, 0.95, 0.80), vec3(1.20, 1.07, 0.88), id), start = varying(ta.w), tone = varying(mix(ta.xyz, tb.xyz, who.y.fract())), late = smoothstep(0.0, 0.55, U.autumn.mul(1.75).sub(start).sub(id.mul(0.35)).sub(gap.mul(0.25))).mul(sheds), young = U.bloom.mul(sheds), petals = young.mul(flowers).mul(smoothstep(0.30, 0.46, gap.add(sky0.mul(0.12))));
  const green = rgb.mul(hue).mul(mix(vec3(1), vec3(1.22, 1.16, 0.86), young)), leafy = mix(mix(green, tone.mul(lum.mul(3.4).add(0.12)), late), mix(vec3(1.10, 0.52, 0.64), vec3(1.08, 0.70, 0.74), step(0.5, id)).mul(lum.mul(2.6).add(0.36)), petals.mul(0.86)), c = mix(rgb, leafy, leaf);
  const cover = smoothstep(float(1.12).sub(U.snow.mul(0.72)), float(1.26).sub(U.snow.mul(0.72)), sky0.mul(0.80).add(sun0.mul(0.20)).add(n(p.xz.mul(0.43).add(p.y.mul(0.21))).a.mul(0.34))).mul(mix(float(0.55), float(1), leaf)).mul(smoothstep(0.02, 0.2, U.snow)), paint = shade(mix(c, mix(vec3(0.66, 0.73, 0.84), vec3(0.95, 0.97, 1.0), grain.a), cover.mul(0.9)));
  // Deep in the wood the light stays in the crowns.
  const gloom = mix(float(1), smoothstep(-0.25, 1.75, low), dense), sun = sun0.mul(mix(float(1), smoothstep(0.1, 1.5, low), dense.mul(0.85))), sky = sky0.mul(gloom);
  const flown = (kind, g) => { const bare = U.bare.mul(bares), some = step(0.01, bare); return step(g, bare.mul(0.62).add(bare.mul(id).mul(0.12)).sub(0.001)).mul(some).mul(kind).add(some.mul(kind.oneMinus())).clamp(0, 1).oneMinus(); };
  const px = at.mul(grid).mul(T.cell), lod = max(log2(max(length(dFdx(px)), length(dFdy(px)))), 0), solid = pic.a.mul(lod.mul(0.22).add(1)); mat.opacityNode = solid.mul(flown(leaf, gap));
  mat.colorNode = paint.mul(sun); mat.normalNode = cameraViewMatrix.mul(vec4(SUN.x, SUN.y, SUN.z, 0)).xyz.normalize(); mat.aoNode = float(0); mat.emissiveNode = paint.mul(sky).mul(U.sky).mul(vec3(1.66, 1.60, 1.42)); mat.receivedShadowPositionNode = p.add(node(SUN).mul(reach));
  const dark = texture(T.shadow, at); mat.maskShadowNode = dark.r.mul(flown(smoothstep(0.35, 0.65, dark.g), n(at.mul(31)).g)).greaterThan(0.42);
  /** Another set of photographs, and how far the eye has turned away from where they were taken. */
  mat.userData.side = (k, set) => { const d = lookOf(EIGHTH * (1 + k)); way.look.value.copy(d); way.right.value.copy(across(d)); way.up.value.copy(upward(d)); book.lists[0].forEach((v, i) => { const l = set.looks[i]; if (l) { v.set(...l.at, l.w); book.lists[1][i].x = l.h; book.lists[1][i].y = l.deep; } }); pic.value = set.colour; light.value = deepTex.value = relief.value = set.light; };
  mat.userData.turn = (yaw, off) => { way.yaw.value.set(Math.cos(yaw), Math.sin(yaw)); way.spin.value.set(Math.cos(off), Math.sin(off)); }; return mat;
}

/** The photographs from the other sides: three at most are kept, the longest unused goes first. */
const sides = new Map(); function sideSet(k) { let s = sides.get(k); if (s) { sides.delete(k); sides.set(k, s); return s; } sides.set(k, s = {}); woodsFrom(k).then((v) => Object.assign(s, v), (e) => { console.warn('No trees from side ' + k, e.message); s.failed = true; }); for (const [q, o] of sides) { if (sides.size <= 3) break; if (q === k || !o.colour) continue; o.colour.dispose(); o.light.dispose(); sides.delete(q); } return s; }

const sheet = (k) => { const g = new THREE.PlaneGeometry(2, 2, k, k); g.deleteAttribute('normal'); g.deleteAttribute('uv'); return g; };
/** Lays out beds of trees. A tree: { name, x, y, z, w, h, id, dense, blossom }. */
export function createWoods(group, C, Q) {
  const book = album(), mat = material(C, book), fine = sheet({ low: 12, mid: 18, high: 26 }[Q.level] || 18), coarse = sheet({ low: 3, mid: 5, high: 8 }[Q.level] || 5), beds = new Set(); let near = false, bare = false;
  /** room for so many trees around a place; a second body holds the bare branches, seen only when leaves have fallen. */
  function bed(room, middle, radius, shadows = true) {
    const make = () => { const A = [4, 4, 4].map((k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(room * k), k); a.setUsage(THREE.DynamicDrawUsage); return a; }), body = (g) => { const b = new THREE.InstancedBufferGeometry(); b.setIndex(g.index); b.setAttribute('position', g.attributes.position); ['iAt', 'iWho', 'iMore'].forEach((k, i) => b.setAttribute(k, A[i])); b.instanceCount = 0; b.boundingSphere = new THREE.Sphere(middle.clone(), radius); return b; }, g = [body(coarse), body(fine)], mesh = new THREE.Mesh(g[near ? 1 : 0], mat); mesh.name = 'tree'; mesh.castShadow = shadows; mesh.receiveShadow = true; mesh.visible = false; group.add(mesh); return { A, g, mesh }; }, full = make(), wood = make(); let count = 0;
    const write = (b, i, t, cell, back) => { const [a, w, m] = b.A; a.setXYZW(i, t.x, t.y - (t.sink || 0), t.z, t.w); w.setXYZW(i, cell, Math.min(0.999, t.id) + (t.blossom ? 1 : 0), t.dense || 0, back); m.setXYZW(i, t.h, t.tilt || 0, 0, 0); for (const q of b.A) q.needsUpdate = true; }, show = () => { full.mesh.visible = count > 0; wood.mesh.visible = bare && count > 0; };
    const me = { set(i, t) { write(full, i, t, book.find[t.name], 0); const f = book.find[t.name + '-wood']; f == null ? me.off(wood, i) : write(wood, i, t, f, 0.02); }, off(b, i) { b.A[0].setW(i, 0); b.A[2].setX(i, 0); b.A[0].needsUpdate = b.A[2].needsUpdate = true; }, hide(i) { me.off(full, i); me.off(wood, i); }, count(k) { count = k; for (const b of [full, wood]) for (const g of b.g) g.instanceCount = k; show(); }, fill(list) { list.forEach((t, i) => me.set(i, t)); me.count(list.length); }, mode() { for (const b of [full, wood]) b.mesh.geometry = b.g[near ? 1 : 0]; show(); } }; beds.add(me); return me;
  }
  const first = { looks: [], colour: TEX.woods.colour, light: TEX.woods.light }; for (const t of Object.values(TEX.woods.info.trees)) for (const w of ['full', 'wood']) if (t[w]) first.looks[t[w].cell] = t[w].look;
  let shown = 0, yaw0 = NaN; const wrap = (a) => a - Math.round(a / (EIGHTH * 8)) * EIGHTH * 8, off = (yaw, k) => wrap(yaw - EIGHTH * (1 + k)), nearest = (yaw) => ((Math.round(yaw / EIGHTH) - 1) % 8 + 8) % 8;
  /** All trees turn towards the eye; past the middle between two sides the next photographs are taken, as soon as they are there. */
  function round(yaw) {
    const k = nearest(yaw); if (yaw === yaw0 && k === shown) return; yaw0 = yaw; const d = off(yaw, shown); if (k !== shown && Math.abs(d) > EIGHTH * 0.56) { const s = k ? sideSet(k) : first; if (s?.colour) { mat.userData.side(k, s); shown = k; } } else if (Math.abs(d) > EIGHTH * 0.2) { const next = ((shown + Math.sign(d)) % 8 + 8) % 8; if (next) sideSet(next); }
    mat.userData.turn(yaw, off(yaw, shown));
  }
  return { bed, update(dist, yaw = EIGHTH) { round(yaw); const a = dist < (near ? 19 : 18), b = C.U.bare.value > 0.005; if (a !== near || b !== bare) { near = a; bare = b; for (const m of beds) m.mode(); } } };
}
