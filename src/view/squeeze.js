// Pictures the graphics card can read while they stay packed: a quarter of the memory, and quicker to draw because less has to be fetched. The files that travel
// over the net are small WebP pictures; they are repacked here, on the player's own machine, into what its card understands: BC7 (computers) or ASTC (tablets,
// phones). Every block of 4 × 4 points becomes 16 bytes: two colours and, for each point, how far it lies between them. Own code; runs in helpers beside the game.
const F = Math.floor;
/** BC7, mode 6: 7 bits a channel and one shared, sixteen steps. */
const BC = [0, 4, 9, 13, 17, 21, 26, 30, 34, 38, 43, 47, 51, 55, 60, 64];
const nearest = (list) => Uint8Array.from({ length: 65 }, (_, w) => list.reduce((b, v, i) => (Math.abs(v - w) < Math.abs(list[b] - w) ? i : b), 0));
/** ASTC keeps steps as a digit of three plus some bits; five such digits share one byte. This is the table of the standard, turned round. */
const trits = () => { const back = new Uint8Array(243).fill(255); for (let T = 0; T < 256; T++) { const b = (i) => (T >> i) & 1; let C, t0, t1, t2, t3, t4; if ((T >> 2 & 7) === 7) { C = (T >> 5 << 2) | (T & 3); t4 = t3 = 2; } else { C = T & 31; if ((T >> 5 & 3) === 3) { t4 = 2; t3 = b(7); } else { t4 = b(7); t3 = T >> 5 & 3; } } const c = (i) => (C >> i) & 1; if ((C & 3) === 3) { t2 = 2; t1 = c(4); t0 = (c(3) << 1) | (c(2) & (1 - c(3))); } else if ((C >> 2 & 3) === 3) { t2 = 2; t1 = 2; t0 = C & 3; } else { t2 = c(4); t1 = C >> 2 & 3; t0 = (c(1) << 1) | (c(0) & (1 - c(1))); } const k = t0 + t1 * 3 + t2 * 9 + t3 * 27 + t4 * 81; if (t0 < 3 && t1 < 3 && back[k] === 255) back[k] = T; } return back; };
/** The steps of a scale with one digit of three and `n` bits, in rising order: [value, code]. */
const scale = (n) => { const out = []; for (let D = 0; D < 3; D++) for (let m = 0; m < 1 << n; m++) { const a = m & 1 ? 127 : 0, b = m >> 1 & 1; let T = D * (n === 1 ? 50 : 23) + (n === 2 && b ? 69 : 0); T ^= a; T = (a & 32) | (T >> 2); out.push([T > 32 ? T + 1 : T, (D << n) | m]); } return out.sort((p, q) => p[0] - q[0]); };
const S6 = scale(1), S12 = scale(2), V6 = S6.map((s) => s[0]), V12 = S12.map((s) => s[0]), C6 = S6.map((s) => s[1]), C12 = S12.map((s) => s[1]), BACK = trits(), nBC = nearest(BC), n6 = nearest(V6), n12 = nearest(V12);
const turn32 = (v) => { v = ((v >>> 1) & 0x55555555) | ((v & 0x55555555) << 1); v = ((v >>> 2) & 0x33333333) | ((v & 0x33333333) << 2); v = ((v >>> 4) & 0x0f0f0f0f) | ((v & 0x0f0f0f0f) << 4); v = ((v >>> 8) & 0x00ff00ff) | ((v & 0x00ff00ff) << 8); return (v >>> 16) | (v << 16); };

/** Packs one picture; returns its blocks. kind: 'bc7' or 'astc'. */
export function pack(px, w, h, kind) {
  const X = Math.max(1, (w + 3) >> 2), Y = Math.max(1, (h + 3) >> 2), out = new Uint32Array(X * Y * 4), p = new Float32Array(64), id = new Uint8Array(16), ix = new Uint8Array(16), e = new Float64Array(8), q = new Int32Array(8), bc = kind === 'bc7'; let o = 0;
  for (let by = 0; by < Y; by++) for (let bx = 0; bx < X; bx++, o += 4) {
    let m0 = 0, m1 = 0, m2 = 0, m3 = 0, lo = 255; for (let j = 0, n = 0; j < 4; j++) { const row = Math.min(h - 1, by * 4 + j) * w; for (let i = 0; i < 4; i++, n += 4) { const s = (row + Math.min(w - 1, bx * 4 + i)) * 4, a = px[s], b = px[s + 1], c = px[s + 2], d = px[s + 3]; p[n] = a; p[n + 1] = b; p[n + 2] = c; p[n + 3] = d; m0 += a; m1 += b; m2 += c; m3 += d; if (d < lo) lo = d; } } m0 /= 16; m1 /= 16; m2 /= 16; m3 /= 16;
    // The line through colour space along which the sixteen points spread most.
    let a00 = 0, a01 = 0, a02 = 0, a03 = 0, a11 = 0, a12 = 0, a13 = 0, a22 = 0, a23 = 0, a33 = 0; for (let n = 0; n < 64; n += 4) { const a = p[n] - m0, b = p[n + 1] - m1, c = p[n + 2] - m2, d = p[n + 3] - m3; a00 += a * a; a01 += a * b; a02 += a * c; a03 += a * d; a11 += b * b; a12 += b * c; a13 += b * d; a22 += c * c; a23 += c * d; a33 += d * d; }
    const flat = a00 + a11 + a22 + a33 < 0.5; let v0 = 1, v1 = 1, v2 = 1, v3 = 0; const opaque = lo === 255;
    if (!flat) { const g = Math.max(a00, a11, a22, a33); if (g === a00) { v0 = a00; v1 = a01; v2 = a02; v3 = a03; } else if (g === a11) { v0 = a01; v1 = a11; v2 = a12; v3 = a13; } else if (g === a22) { v0 = a02; v1 = a12; v2 = a22; v3 = a23; } else { v0 = a03; v1 = a13; v2 = a23; v3 = a33; } for (let k = 0; k < 5; k++) { const x = a00 * v0 + a01 * v1 + a02 * v2 + a03 * v3, y = a01 * v0 + a11 * v1 + a12 * v2 + a13 * v3, z = a02 * v0 + a12 * v1 + a22 * v2 + a23 * v3, u = a03 * v0 + a13 * v1 + a23 * v2 + a33 * v3, l = 1 / Math.sqrt(x * x + y * y + z * z + u * u); v0 = x * l; v1 = y * l; v2 = z * l; v3 = u * l; }
      let s = 1e9, t = -1e9; for (let n = 0; n < 64; n += 4) { const d = (p[n] - m0) * v0 + (p[n + 1] - m1) * v1 + (p[n + 2] - m2) * v2 + (p[n + 3] - m3) * v3; if (d < s) s = d; if (d > t) t = d; } e[0] = m0 + v0 * s; e[1] = m1 + v1 * s; e[2] = m2 + v2 * s; e[3] = m3 + v3 * s; e[4] = m0 + v0 * t; e[5] = m1 + v1 * t; e[6] = m2 + v2 * t; e[7] = m3 + v3 * t; } else { e[0] = e[4] = m0; e[1] = e[5] = m1; e[2] = e[6] = m2; e[3] = e[7] = m3; }
    const W = bc ? BC : opaque ? V12 : V6, N = bc ? nBC : opaque ? n12 : n6;
    for (let pass = 0; pass < (flat ? 1 : 2); pass++) {
      // Round the two ends to what can be written down…
      if (bc) for (let k = 0; k < 8; k += 4) { let best = 1e9, bit = 1; for (let b = opaque ? 1 : 0; b < 2; b++) { let er = 0; for (let c = 0; c < 4; c++) { const x = e[k + c], r = Math.min(127, Math.max(0, Math.round((x - b) / 2))) * 2 + b, d = r - x; er += d * d; } if (er < best) { best = er; bit = b; } } for (let c = 0; c < 4; c++) q[k + c] = Math.min(127, Math.max(0, Math.round((e[k + c] - bit) / 2))) * 2 + bit; } else for (let c = 0; c < 8; c++) q[c] = Math.min(255, Math.max(0, Math.round(e[c])));
      const d0 = q[4] - q[0], d1 = q[5] - q[1], d2 = q[6] - q[2], d3 = q[7] - q[3], l = d0 * d0 + d1 * d1 + d2 * d2 + d3 * d3, f = l ? 64 / l : 0; for (let n = 0, i = 0; n < 64; n += 4, i++) { const t = ((p[n] - q[0]) * d0 + (p[n + 1] - q[1]) * d1 + (p[n + 2] - q[2]) * d2 + (p[n + 3] - q[3]) * d3) * f; id[i] = N[t <= 0 ? 0 : t >= 64 ? 64 : (t + 0.5) | 0]; }
      // …then, knowing where every point landed, move the ends to where they serve all of them best.
      if (pass === 0 && !flat) { let aa = 0, ab = 0, bb = 0, x0 = 0, x1 = 0, x2 = 0, x3 = 0, y0 = 0, y1 = 0, y2 = 0, y3 = 0; for (let n = 0, i = 0; n < 64; n += 4, i++) { const b = W[id[i]] / 64, a = 1 - b; aa += a * a; ab += a * b; bb += b * b; x0 += a * p[n]; x1 += a * p[n + 1]; x2 += a * p[n + 2]; x3 += a * p[n + 3]; y0 += b * p[n]; y1 += b * p[n + 1]; y2 += b * p[n + 2]; y3 += b * p[n + 3]; } const det = aa * bb - ab * ab; if (det < 1e-6) break; const g = 1 / det; e[0] = (x0 * bb - y0 * ab) * g; e[1] = (x1 * bb - y1 * ab) * g; e[2] = (x2 * bb - y2 * ab) * g; e[3] = (x3 * bb - y3 * ab) * g; e[4] = (y0 * aa - x0 * ab) * g; e[5] = (y1 * aa - x1 * ab) * g; e[6] = (y2 * aa - x2 * ab) * g; e[7] = (y3 * aa - x3 * ab) * g; for (let c = 0; c < 8; c++) e[c] = Math.min(255, Math.max(0, e[c])); }
    }
    const last = W.length - 1;
    if (bc) {
      let a = 0, b = 4; if (id[0] > 7) { a = 4; b = 0; for (let i = 0; i < 16; i++) id[i] = 15 - id[i]; }
      const G1 = q[b + 1] >> 1; out[o] = 64 | (q[a] >> 1) << 7 | (q[b] >> 1) << 14 | (q[a + 1] >> 1) << 21 | (G1 & 15) << 28; out[o + 1] = G1 >> 4 | (q[a + 2] >> 1) << 3 | (q[b + 2] >> 1) << 10 | (q[a + 3] >> 1) << 17 | (q[b + 3] >> 1) << 24 | (q[a] & 1) << 31;
      out[o + 2] = (q[b] & 1) | id[0] << 1 | id[1] << 4 | id[2] << 8 | id[3] << 12 | id[4] << 16 | id[5] << 20 | id[6] << 24 | id[7] << 28; out[o + 3] = id[8] | id[9] << 4 | id[10] << 8 | id[11] << 12 | id[12] << 16 | id[13] << 20 | id[14] << 24 | id[15] << 28;
    } else {
      let a = 0, b = 4; if (q[4] + q[5] + q[6] < q[0] + q[1] + q[2]) { a = 4; b = 0; for (let i = 0; i < 16; i++) id[i] = last - id[i]; } /* the darker end has to come first */
      const bits = opaque ? 2 : 1, code = opaque ? C12 : C6, mask = (1 << bits) - 1; for (let i = 0; i < 16; i++) ix[i] = code[id[i]]; let s0 = 0, s1 = 0, at = 0; const put = (v, n) => { if (at < 32) { s0 |= v << at; if (at + n > 32) s1 |= v >> (32 - at); } else s1 |= v << (at - 32); at += n; };
      for (let g = 0; g < 16; g += 5) { let t = 0; for (let k = 4; k >= 0; k--) t = t * 3 + (g + k < 16 ? ix[g + k] >> bits : 0); const T = BACK[t]; put(ix[g] & mask, bits); put(T & 3, 2); if (g + 1 < 16) { put(ix[g + 1] & mask, bits); put(T >> 2 & 3, 2); put(ix[g + 2] & mask, bits); put(T >> 4 & 1, 1); put(ix[g + 3] & mask, bits); put(T >> 5 & 3, 2); put(ix[g + 4] & mask, bits); put(T >> 7, 1); } }
      out[o] = (opaque ? 0x251 : 0x43) | (opaque ? 8 : 12) << 13 | q[a] << 17 | (q[b] & 127) << 25; out[o + 1] = q[b] >> 7 | q[a + 1] << 1 | q[b + 1] << 9 | q[a + 2] << 17 | (q[b + 2] & 127) << 25; out[o + 2] = q[b + 2] >> 7 | (opaque ? 0 : q[a + 3] << 1 | q[b + 3] << 9) | turn32(s1); out[o + 3] = turn32(s0);
    }
  }
  return new Uint8Array(out.buffer);
}

/** Two numbers of every point, each packed for itself: facings keep their direction, which one line through colour space would spoil. A quarter of the work of the
 *  card, half the memory, and nothing to see. first: where the two begin in the four. kind: 'bc5' (computers) or 'eac' (tablets, phones). */
const EAC = [[-3, -5, -7, -9, 2, 4, 6, 8], [-3, -6, -8, -12, 2, 5, 7, 11], [-2, -6, -8, -10, 1, 5, 7, 9], [-1, -2, -3, -10, 0, 1, 2, 9]], EACN = [15, 4, 8, 13];
export function pair(px, w, h, first, kind) {
  const X = Math.max(1, (w + 3) >> 2), Y = Math.max(1, (h + 3) >> 2), out = new Uint8Array(X * Y * 16), v = new Uint8Array(16), id = new Uint8Array(16), keep = new Uint8Array(16); let o = 0;
  for (let by = 0; by < Y; by++) for (let bx = 0; bx < X; bx++) for (let c = first; c < first + 2; c++, o += 8) {
    let lo = 255, hi = 0; for (let j = 0, n = 0; j < 4; j++) { const row = Math.min(h - 1, by * 4 + j) * w; for (let i = 0; i < 4; i++, n++) { const q = v[n] = px[(row + Math.min(w - 1, bx * 4 + i)) * 4 + c]; if (q < lo) lo = q; if (q > hi) hi = q; } }
    if (kind === 'bc5') {
      if (hi === lo) { out[o] = hi; out[o + 1] = lo; continue; } out[o] = hi; out[o + 1] = lo; const f = 7 / (hi - lo); let a = 0, b = 0;
      for (let n = 0; n < 16; n++) { const k = ((hi - v[n]) * f + 0.5) | 0, code = k === 0 ? 0 : k === 7 ? 1 : k + 1; if (n < 8) a |= code << (n * 3); else b |= code << ((n - 8) * 3); }
      out[o + 2] = a; out[o + 3] = a >> 8; out[o + 4] = a >> 16; out[o + 5] = b; out[o + 6] = b >> 8; out[o + 7] = b >> 16;
    } else {
      // a middle, a step and one of a few scales of eight; values are written column by column, the first in the highest bits
      let best = 1e9, B = 0, M = 1, T = 0; for (let t = 0; t < 4 && best > 0; t++) {
        const s = EAC[t], top = s[7], low = s[3], m = Math.min(15, Math.max(1, Math.round((hi - lo) / (top - low)))); for (let k = m; k <= Math.min(15, m + 1) && best > 0; k++) {
          const mid = Math.min(255, Math.max(0, Math.round((hi + lo) / 2 - (top + low) * k / 2))); let er = 0; for (let n = 0; n < 16 && er < best; n++) { let d = 1e9, at = 0; for (let i = 0; i < 8; i++) { const e = Math.min(255, Math.max(0, mid + s[i] * k)) - v[n], q = e * e; if (q < d) { d = q; at = i; } } er += d; id[n] = at; } if (er < best) { best = er; B = mid; M = k; T = t; keep.set(id); }
        } }
      out[o] = B; out[o + 1] = M << 4 | EACN[T]; let a = 0, b = 0; for (let n = 0; n < 16; n++) { const code = keep[(n & 3) * 4 + (n >> 2)]; if (n < 8) a = a << 3 | code; else b = b << 3 | code; } out[o + 2] = a >> 16; out[o + 3] = a >> 8; out[o + 4] = a; out[o + 5] = b >> 16; out[o + 6] = b >> 8; out[o + 7] = b;
    }
  }
  return out;
}

const LIGHT = Float32Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }), DARK = Uint8Array.from({ length: 4097 }, (_, i) => { const c = i / 4096; return Math.round(255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055)); });
/** The next smaller picture: four points become one, colours mixed as light. */
function half(px, w, h, colour) { const X = Math.max(1, w >> 1), Y = Math.max(1, h >> 1), out = new Uint8Array(X * Y * 4), dx = w > 1 ? 4 : 0, dy = h > 1 ? w * 4 : 0; for (let y = 0, o = 0; y < Y; y++) for (let x = 0; x < X; x++, o += 4) { const s = (y * (h > 1 ? 2 : 1) * w + x * (w > 1 ? 2 : 1)) * 4; if (colour) for (let c = 0; c < 3; c++) out[o + c] = DARK[((LIGHT[px[s + c]] + LIGHT[px[s + dx + c]] + LIGHT[px[s + dy + c]] + LIGHT[px[s + dx + dy + c]]) * 1024 + 0.5) | 0]; else for (let c = 0; c < 3; c++) out[o + c] = (px[s + c] + px[s + dx + c] + px[s + dy + c] + px[s + dx + dy + c] + 2) >> 2; out[o + 3] = (px[s + 3] + px[s + dx + 3] + px[s + dy + 3] + px[s + dx + dy + 3] + 2) >> 2; } return out; }
/** A picture (or several of one size, one below the other) with all its smaller versions, packed. cut: leaves must not melt away in the distance, so every version keeps the first one's share of solid points. one: only the picture itself, no smaller ones. */
export function squeeze({ px, w, h, layers = 1, colour = false, cut = 0, kind, one: single = false }) {
  const mips = [], size = w * h * 4, two = kind === 'bc5' || kind === 'eac', share = (d, k) => { let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] * k > cut) n++; return n / (d.length / 4); }; let now = Array.from({ length: layers }, (_, i) => px.subarray(i * size, i * size + size)), W = w, H = h; const goal = cut ? now.map((d) => share(d, 1)) : null;
  for (;;) {
    const parts = two ? [0, 2].flatMap((first) => now.map((d) => pair(d, W, H, first, kind))) : now.map((d, i) => { if (cut && mips.length) { let a = 0.5, b = 4; for (let s = 0; s < 8; s++) { const k = (a + b) / 2; share(d, k) < goal[i] ? (a = k) : (b = k); } d = d.slice(); for (let j = 3; j < d.length; j += 4) d[j] = Math.min(255, d[j] * b); } return kind ? pack(d, W, H, kind) : d; }), one = parts[0].length, data = parts.length === 1 ? parts[0] : new Uint8Array(one * parts.length); if (parts.length > 1) parts.forEach((d, i) => data.set(d, i * one)); mips.push({ data, width: W, height: H });
    if (single || (W === 1 && H === 1)) return mips; now = now.map((d) => half(d, W, H, colour)); W = Math.max(1, W >> 1); H = Math.max(1, H >> 1);
  }
}
