// What can this machine draw? Asked once, before anything is loaded: a short test with a picture of about the same kind of work as the land of a match, a look at the
// name of the graphics chip, and a little arithmetic for the processor. The answer is remembered (hm-machine); what the player chooses in the settings always wins.
export const LEVELS = ['flat', 'min', 'low', 'mid', 'high'];
const KEY = 'hm-machine', TEST = 2 /* change it when the test or the levels change: every device is looked at again */;
/** Milliseconds for a million pixels of a match, for each nanosecond that one pixel of the test takes; measured on a small built-in chip, a large card and without any card. */
export const WORK = { flat: 1.2, min: 3.5, low: 9.1, mid: 17.1, high: 18.1 }, RATIO = { flat: 1.25, min: 1, low: 1.25, mid: 1.6, high: 2 }, SMOOTH = 18, /* a phone in the hand must stay cool, and its battery full */ COOL = 9;
/** A chip that is only pretended by the processor. */
export const pretended = (name) => /swiftshader|llvmpipe|softpipe|software|basic render|mesa offscreen/i.test(name || '');
/** "ANGLE (AMD, AMD Radeon(TM) Graphics (0x000013C0) Direct3D11 …)" → "AMD Radeon Graphics" */
export function called(name) { let s = String(name || ''); const a = /^ANGLE \((.*)\)$/.exec(s); if (a) { const p = a[1].split(', '); s = p[1] || p[0]; } s = s.replace(/^ANGLE Metal Renderer: /, '').replace(/\((TM|R|C)\)/gi, '').replace(/\s*\(0x[0-9a-f]+\).*$/i, '').replace(/\s*(Direct3D|OpenGL|Vulkan|D3D|vs_|\/PCIe|\/SSE).*$/i, '').replace(/^NVIDIA NVIDIA/, 'NVIDIA').replace(/\s+/g, ' ').trim(); return s.length > 2 && s.length < 48 ? s : ''; }

/** Which level fits. cost: nanoseconds for a pixel of the test; brain: milliseconds of arithmetic; memory: gigabytes, when the browser tells; wide, high: the screen; ratio: its sharpness. */
export function pickLevel({ cost, brain = 0, memory = 0, name = '', phone = false, touch = false, wide = 1920, high = 1080, ratio = 1 }) {
  if (pretended(name) || !(cost > 0)) return 'flat'; if (memory && memory <= 2) return 'flat';
  // A little sharpness may be given up for a level: the game lowers it by itself when a battle gets heavy (stage.js).
  const most = LEVELS.indexOf(phone || brain > 14 ? 'low' : touch || (memory && memory <= 4) ? 'mid' : 'high'), time = (l) => cost * WORK[l] * wide * high * Math.min(ratio, Math.max(1, RATIO[l] * 0.72)) ** 2 / 1e6; if (brain > (phone ? 24 : 40)) return 'flat';
  for (let i = most; i > 0; i--) if (time(LEVELS[i]) <= (phone ? COOL : SMOOTH)) return LEVELS[i]; return 'flat';
}

const VERT = '#version 300 es\nvoid main() { vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }';
const FRAG = `#version 300 es
precision highp float; uniform sampler2D t; uniform float k; out vec4 o;
void main() { vec2 p = gl_FragCoord.xy * 0.011 + k; vec4 s = vec4(0.0); float w = 0.5; for (int i = 0; i < 12; i++) { vec4 c = texture(t, p); s += smoothstep(0.2, 0.8, c) * w; p = vec2(p.x * 0.83 - p.y * 0.61, p.x * 0.61 + p.y * 0.83) * 1.07 + c.rg * 0.02; w = mix(w, c.a, 0.2); } vec3 n = normalize(s.xyz + 0.1); o = vec4(pow(max(dot(n, vec3(0.6, 0.7, 0.4)), 0.0), 8.0) * s.rgb, 0.01); }`;
/** Draws the test picture in a canvas of its own: { name, cost } or null when there is no WebGL 2. */
export function tryPicture(canvas = document.createElement('canvas'), clock = () => performance.now()) {
  const N = 384; canvas.width = canvas.height = 4; const gl = canvas.getContext('webgl2', { antialias: false, depth: false, powerPreference: 'high-performance' }); if (!gl) return null; let name = ''; try { const d = gl.getExtension('WEBGL_debug_renderer_info'); name = gl.getParameter(d ? d.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || ''; } catch { /* it does not say */ }
  try {
    if (pretended(name)) return { name, cost: 999 }; const part = (kind, text) => { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); return s; }, prog = gl.createProgram(); gl.attachShader(prog, part(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, part(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return { name, cost: 0 }; gl.useProgram(prog);
    const T = 512, px = new Uint8Array(T * T * 4); let h = 9; for (let i = 0; i < px.length; i++) { h = Math.imul(h ^ (h >>> 13), 1103515245) + 12345 | 0; px[i] = h >>> 16; } gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, T, T, 0, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.generateMipmap(gl.TEXTURE_2D);
    const to = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, to); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, N, N); gl.bindFramebuffer(gl.FRAMEBUFFER, gl.createFramebuffer()); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, to, 0); gl.viewport(0, 0, N, N); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); /* every layer counts: nothing may be skipped as hidden */ gl.uniform1i(gl.getUniformLocation(prog, 't'), 0); const k = gl.getUniformLocation(prog, 'k'), one = new Uint8Array(4);
    const run = (n) => { const a = clock(); for (let i = 0; i < n; i++) { gl.uniform1f(k, i * 0.13); gl.drawArrays(gl.TRIANGLES, 0, 3); } gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); return clock() - a; };
    run(1); const from = clock(); let n = 2, t = run(n); while (t < 14 && n < 4096 && clock() - from < 250) { n = Math.min(4096, Math.ceil(n * Math.min(8, Math.max(2, 20 / Math.max(t, 0.5))))); t = run(n); } /* a chip that was asleep needs a moment to wake up: the best of three counts */ if (clock() - from < 400) for (let i = 0; i < 2; i++) t = Math.min(t, run(n)); return { name, cost: t * 1e6 / (n * N * N) };
  } finally { gl.getExtension('WEBGL_lose_context')?.loseContext(); }
}
/** The same sum on every device: milliseconds. */
export function tryBrain(clock = () => performance.now()) { let best = 1e9, v = 1; const a = new Float64Array(4096); for (let r = 0; r < 3; r++) { const t = clock(); for (let i = 0; i < 900000; i++) { v = Math.imul(v ^ (v >>> 15), 2246822519) + i | 0; const k = v & 4095; a[k] = Math.sqrt(a[(k + 7) & 4095] + (v & 255)); } best = Math.min(best, clock() - t); } return a[1] < 0 ? 0 : best; }

const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; } }, write = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* a private window */ } return v; };
export const remembered = read;
/** Looks at this machine, or remembers what it saw last time. device: { phone, touch }. Answers with { level, name, cost, brain, fresh: has it just been looked at? }. */
export function examine(device, again = false) {
  const nav = navigator, s = { width: Math.max(screen.width, innerWidth), height: Math.max(screen.height, innerHeight) }, like = [TEST, nav.hardwareConcurrency || 0, nav.deviceMemory || 0, Math.max(screen.width, screen.height), Math.min(screen.width, screen.height), Math.round((devicePixelRatio || 1) * 10)].join(' '), old = read(); if (!again && old?.like === like && LEVELS.includes(old.level)) return { ...old, fresh: false };
  let seen = null; try { seen = tryPicture(); } catch (e) { console.warn('the picture test:', e); } const brain = tryBrain(), level = pickLevel({ ...device, cost: seen?.cost || 0, name: seen?.name, brain, memory: nav.deviceMemory || 0, wide: s.width, high: s.height, ratio: devicePixelRatio || 1 }); return { ...write({ like, level, name: called(seen?.name), cost: +(seen?.cost || 0).toFixed(3), brain: +brain.toFixed(1) }), fresh: true };
}
/** It was too much after all: one level less from now on. Answers with the new level, or null when there is none below. */
export function lighter() { const old = read(), i = LEVELS.indexOf(old?.level); if (i < 1) return null; write({ ...old, level: LEVELS[i - 1], cut: true }); return LEVELS[i - 1]; }
