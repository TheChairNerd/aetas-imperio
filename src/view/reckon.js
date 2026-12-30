// Pictures the game works out by itself instead of loading them: the film of the waves and the square of leaves. Pure arithmetic, so the helpers beside the
// page can do it (sheets.js) while somebody looks at the menu.
export const FILM = 32;
function fft(re, im, n, at, step, inv) { // in place, over n numbers that lie `step` apart
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { const p = at + i * step, q = at + j * step; let t = re[p]; re[p] = re[q]; re[q] = t; t = im[p]; im[p] = im[q]; im[q] = t; } }
  for (let len = 2; len <= n; len <<= 1) { const h = len >> 1, a = (inv ? 2 : -2) * Math.PI / len; for (let k = 0; k < h; k++) { const c = Math.cos(a * k), s = Math.sin(a * k); for (let i = k; i < n; i += len) { const p = at + i * step, q = p + h * step, x = re[q] * c - im[q] * s, y = re[q] * s + im[q] * c; re[q] = re[p] - x; im[q] = im[p] - y; re[p] += x; im[p] += y; } } }
}
/** The waves of the sea: FILM pictures of N x N, one after another. Every dot: r g = how steep, b = how high, a = where the crests are sharp. */
export function filmPixels(N) {
  let seed = 7; const rnd = () => { seed = Math.imul(seed ^ (seed >>> 15), 2246822519) + 0x9e3779b9 | 0; const v = Math.imul(seed ^ (seed >>> 13), 3266489917); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; }, gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.2832 * rnd());
  const wx = 0.83, wy = 0.56, peak = 4.2, H = new Float64Array(N * N * 2), W = new Float64Array(N * N), slot = (i) => (i < N / 2 ? i : i - N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const kx = slot(i), ky = slot(j), k = Math.hypot(kx, ky), n = j * N + i; if (!k || k > 40) continue; const c = (kx * wx + ky * wy) / k, away = c > 0 ? 1 : 0.28, e = Math.exp(-1.1 * (peak / k) ** 4) / k ** 3.55 * (0.30 + 0.70 * c * c) * away * Math.exp(-((k / 34) ** 2)), a = Math.sqrt(e); H[n * 2] = gauss() * a; H[n * 2 + 1] = gauss() * a; W[n] = Math.max(1, Math.round(Math.sqrt(k) * 1.55)) * 2 * Math.PI / FILM; }
  const px = new Uint8Array(N * N * 4 * FILM), A = [0, 1, 2, 3].map(() => new Float64Array(N * N)); let g = 0, gh = 0, gl = 0; const all = [];
  for (let f = 0; f < FILM; f++) {
    for (const a of A) a.fill(0); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const n = j * N + i, m = ((N - j) % N) * N + (N - i) % N, kx = slot(i), ky = slot(j), c = Math.cos(W[n] * f), s = Math.sin(W[n] * f), c2 = Math.cos(W[m] * f), s2 = Math.sin(W[m] * f); const re = H[n * 2] * c + H[n * 2 + 1] * s + H[m * 2] * c2 + H[m * 2 + 1] * s2, im = H[n * 2 + 1] * c - H[n * 2] * s - H[m * 2 + 1] * c2 + H[m * 2] * s2; /* the steepness along x and along y in one go, then the height and how sharply it bends */ const ax = -ky * re - kx * im, ay = kx * re - ky * im, l = (kx * kx + ky * ky); A[0][n] = ax; A[1][n] = ay; A[2][n] = re - l * im; A[3][n] = im + l * re; }
    for (const [r, q] of [[A[0], A[1]], [A[2], A[3]]]) { for (let j = 0; j < N; j++) fft(r, q, N, j * N, 1, true); for (let i = 0; i < N; i++) fft(r, q, N, i, N, true); }
    const o = A.map((a) => Float32Array.from(a)); all.push(o); for (let n = 0; n < N * N; n++) { g += o[0][n] ** 2 + o[1][n] ** 2; gh += o[2][n] ** 2; gl += o[3][n] ** 2; }
  }
  const T = N * N * FILM; g = Math.sqrt(g / T / 2); gh = Math.sqrt(gh / T); gl = Math.sqrt(gl / T); const byte = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
  all.forEach((o, f) => { for (let n = 0; n < N * N; n++) { const k = (f * N * N + n) * 4; px[k] = byte(0.5 + o[0][n] / g / 7); px[k + 1] = byte(0.5 + o[1][n] / g / 7); px[k + 2] = byte(0.5 + o[2][n] / gh / 6); px[k + 3] = byte((o[3][n] / gl - 0.7) / 2.6); } });
  return px;
}
/** A square of leaves lying over each other, and one of needles, that repeats without a seam: how bright, how high. */
export const LEAFY = 256;
export function leafPixels() {
  const N = LEAFY, a = new Float32Array(N * N * 4).fill(0.12); let s = 77; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const stroke = (k, cx, cy, dir, long, wide, high, tone) => { const c = Math.cos(dir), n = Math.sin(dir), e = Math.ceil(long / 2 + 1); for (let y = -e; y <= e; y++) for (let x = -e; x <= e; x++) { const u = (x * c + y * n) / long + 0.5, v = (y * c - x * n) / wide; if (u < 0 || u > 1) continue; const edge = Math.pow(Math.sin(Math.PI * Math.pow(u, 0.8)), 0.8) * 0.5; if (Math.abs(v) > edge) continue; const i = (((cy + y | 0) + N * 2) % N * N + ((cx + x | 0) + N * 2) % N) * 4 + k; a[i] = tone * (0.80 + 0.28 * u + 0.16 * Math.sign(v)) * (Math.abs(v) < 0.05 && wide > 5 ? 1.18 : 1); a[i + 1] = high; } };
  for (let i = 0; i < 1500; i++) { const t = i / 1500; stroke(0, r() * N, r() * N, r() * 6.283, 17 + r() * 9, 10 + r() * 5, 0.1 + t * 0.9, (0.30 + 0.62 * t) * (0.86 + r() * 0.28)); }
  for (let i = 0; i < 260; i++) { const t = i / 260, x = r() * N, y = r() * N, d = r() * 6.283; for (let j = 0; j < 26; j++) { const w = (j / 25 - 0.5) * 2.5, b = j / 25 * 16; stroke(2, x + Math.cos(d) * b + Math.cos(d + w) * 8, y + Math.sin(d) * b + Math.sin(d + w) * 8, d + w, 15 + r() * 5, 2.4, 0.1 + t * 0.9, (0.30 + 0.62 * t) * (0.80 + r() * 0.4)); } }
  const mean = [0, 0, 0, 0]; for (let i = 0; i < a.length; i++) mean[i & 3] += a[i] / (N * N); const data = new Uint8Array(a.length); for (let i = 0; i < a.length; i++) data[i] = Math.max(0, Math.min(255, a[i] / mean[i & 3] * 127.5)); return data;
}
