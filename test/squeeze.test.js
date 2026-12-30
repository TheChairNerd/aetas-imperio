import { test, expect } from 'vitest';
import { pack, squeeze } from '../src/view/squeeze.js';
const BC = [0, 4, 9, 13, 17, 21, 26, 30, 34, 38, 43, 47, 51, 55, 60, 64];
/** Unpacks what pack() writes, following the two standards. */
export function unpack(d, w, h, kind) {
  const X = (w + 3) >> 2, out = new Uint8Array(w * h * 4), v = new DataView(d.buffer, d.byteOffset, d.length);
  for (let b = 0; b < d.length / 16; b++) {
    let n = 0n; for (let i = 3; i >= 0; i--) n = (n << 32n) | BigInt(v.getUint32(b * 16 + i * 4, true)); const get = (at, c) => Number((n >> BigInt(at)) & ((1n << BigInt(c)) - 1n)), e = [], W = [];
    if (kind === 'bc7') { expect(get(0, 7)).toBe(64); for (let c = 0; c < 4; c++) for (let s = 0; s < 2; s++) e[s * 4 + c] = (get(7 + c * 14 + s * 7, 7) << 1) | get(63 + s, 1); W.push(BC[get(65, 3)]); for (let i = 1; i < 16; i++) W.push(BC[get(64 + i * 4, 4)]); }
    else {
      const mode = get(0, 11), cem = get(13, 4), bits = mode === 0x251 ? 2 : 1; expect([0x251, 0x43]).toContain(mode); expect(cem).toBe(bits === 2 ? 8 : 12); expect(get(11, 2)).toBe(0); for (let c = 0; c < (cem === 8 ? 3 : 4); c++) { e[c] = get(17 + c * 16, 8); e[4 + c] = get(25 + c * 16, 8); } if (cem === 8) e[3] = e[7] = 255; expect(e[4] + e[5] + e[6]).toBeGreaterThanOrEqual(e[0] + e[1] + e[2]);
      const s = [...Array(64)].map((_, i) => get(127 - i, 1)); let at = 0; const take = (k) => { let r = 0; for (let i = 0; i < k; i++) r |= s[at++] << i; return r; };
      for (let g = 0; g < 16; g += 5) { const m = [take(bits)]; let T = take(2); if (g < 15) { m.push(take(bits)); T |= take(2) << 2; m.push(take(bits)); T |= take(1) << 4; m.push(take(bits)); T |= take(2) << 5; m.push(take(bits)); T |= take(1) << 7; }
        let C, t = [], B = (x, i) => (x >> i) & 1; if ((T >> 2 & 7) === 7) { C = (T >> 5 << 2) | (T & 3); t[4] = t[3] = 2; } else { C = T & 31; if ((T >> 5 & 3) === 3) { t[4] = 2; t[3] = B(T, 7); } else { t[4] = B(T, 7); t[3] = T >> 5 & 3; } } if ((C & 3) === 3) { t[2] = 2; t[1] = B(C, 4); t[0] = B(C, 3) * 2 + (B(C, 2) & (1 - B(C, 3))); } else if ((C >> 2 & 3) === 3) { t[2] = 2; t[1] = 2; t[0] = C & 3; } else { t[2] = B(C, 4); t[1] = C >> 2 & 3; t[0] = B(C, 1) * 2 + (B(C, 0) & (1 - B(C, 1))); }
        m.forEach((q, i) => { const A = q & 1 ? 127 : 0; let r = t[i] * (bits === 1 ? 50 : 23) + (bits === 2 && q & 2 ? 69 : 0); r ^= A; r = (A & 32) | (r >> 2); W.push(r > 32 ? r + 1 : r); }); }
    }
    const x0 = (b % X) * 4, y0 = Math.floor(b / X) * 4; for (let i = 0; i < 16; i++) { const x = x0 + (i & 3), y = y0 + (i >> 2); if (x < w && y < h) for (let c = 0; c < 4; c++) out[(y * w + x) * 4 + c] = (e[c] * (64 - W[i]) + e[4 + c] * W[i] + 32) >> 6; }
  }
  return out;
}
const S = 32, soft = new Uint8Array(S * S * 4); for (let i = 0; i < S * S; i++) { const x = i % S, y = (i / S) | 0; soft.set([60 + x * 4, 90 + y * 3, 40 + x * 2 + y, 255], i * 4); }
const cutout = soft.slice(); for (let i = 0; i < S * S; i++) cutout[i * 4 + 3] = ((i % S) * 7 + ((i / S) | 0) * 13) % 256;
const off = (a, b, c0, c1) => { let s = 0, n = 0; for (let i = 0; i < a.length; i += 4) for (let c = c0; c < c1; c++) { s += (a[i + c] - b[i + c]) ** 2; n++; } return Math.sqrt(s / n); };
test.each(['bc7', 'astc'])('%s keeps colours and cut-outs close to the picture', (kind) => {
  expect(off(soft, unpack(pack(soft, S, S, kind), S, S, kind), 0, 4)).toBeLessThan(3); expect(off(cutout, unpack(pack(cutout, S, S, kind), S, S, kind), 3, 4)).toBeLessThan(9);
  const one = new Uint8Array(64).fill(0).map((_, i) => [12, 200, 77, 255][i & 3]); expect(off(one, unpack(pack(one, 4, 4, kind), 4, 4, kind), 0, 4)).toBeLessThan(1.1);
});
test('every smaller version is there, down to one point, and leaves keep their cover', () => {
  const m = squeeze({ px: cutout, w: S, h: S, kind: 'bc7', cut: 100, colour: true }); expect(m.map((q) => q.width)).toEqual([32, 16, 8, 4, 2, 1]); expect(m.map((q) => q.data.length)).toEqual([1024, 256, 64, 16, 16, 16]);
  const cover = (q) => { const d = unpack(q.data, q.width, q.height, 'bc7'); let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 100) n++; return n / (d.length / 4); }; expect(Math.abs(cover(m[2]) - cover(m[0]))).toBeLessThan(0.15);
  const two = new Uint8Array(S * S * 8); two.set(soft); two.set(cutout, S * S * 4); expect(squeeze({ px: two, w: S, h: S, layers: 2, kind: 'astc' })[0].data.length).toBe(2048);
});
