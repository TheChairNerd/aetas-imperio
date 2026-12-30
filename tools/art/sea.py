# What the sea needs besides its waves (src/view/waves.js): one picture that repeats without a seam. python tools/art/sea.py public/tex
#   sea.webp  r = foam like lace, g = loose bubbles, b = the net of light on the sea floor: a real one, sunlight sent through a computed surface and counted where it lands
import numpy as np, sys, os
from PIL import Image
out = sys.argv[1]; S = 512; rng = np.random.default_rng(11); Y, X = np.mgrid[0:S, 0:S].astype(np.float32) / S
def cells(n, warp, seed):
    """distance to the nearest and to the second nearest of n x n points, on a torus"""
    r = np.random.default_rng(seed); px = ((np.arange(n)[None] + r.random((n, n))) / n).ravel(); py = ((np.arange(n)[:, None] + r.random((n, n))) / n).ravel(); d1 = np.full((S, S), 9.0, np.float32); d2 = d1.copy(); x, y = (X + warp[0]) % 1, (Y + warp[1]) % 1
    for a, b in zip(px, py): dx = np.abs(x - a); dx = np.minimum(dx, 1 - dx); dy = np.abs(y - b); dy = np.minimum(dy, 1 - dy); d = np.hypot(dx, dy) * n; m = d < d1; d2 = np.where(m, d1, np.minimum(d2, d)); d1 = np.where(m, d, d1)
    return d1, d2
def soft(f, seed, octaves=4):
    v = np.zeros((S, S), np.float32); k = 1; t = 0
    for o in range(octaves):
        kx, ky = np.meshgrid(np.fft.fftfreq(S, 1 / S), np.fft.fftfreq(S, 1 / S)); r = np.hypot(kx, ky); w = np.exp(-((r - f * 2 ** o) / (f * 2 ** o * 0.4)) ** 2); q = np.fft.ifft2(np.fft.fft2(np.random.default_rng(seed + o).standard_normal((S, S))) * w).real; v += (q / q.std() * k).astype(np.float32); t += k * k; k *= 0.55
    return v / np.sqrt(t)
w = (soft(3, 5) * 0.012 + soft(12, 9) * 0.004, soft(3, 25) * 0.012 + soft(12, 29) * 0.004); a1, a2 = cells(9, w, 1); b1, b2 = cells(23, w, 2); c1, c2 = cells(56, w, 3); thick = 0.5 + 0.5 * np.tanh(soft(2, 41, 5) * 0.9)
web = lambda d1, d2, t: np.clip(1 - (d2 - d1) / t, 0, 1); lace = np.maximum.reduce([web(a1, a2, 0.10 + 0.34 * thick) ** 1.3, web(b1, b2, 0.12 + 0.42 * thick) ** 1.2 * (0.35 + 0.6 * thick), web(c1, c2, 0.5) * 0.75 * thick]); lace = np.clip(lace * (0.72 + 0.5 * thick) + 0.10 * soft(70, 50, 2) * lace, 0, 1)
bubbles = np.clip(np.clip(1 - c1 / 0.42, 0, 1) * (np.random.default_rng(8).random((S, S)) * 0.1 + 0.95) + np.clip(1 - b1 / 0.25, 0, 1) * 0.6, 0, 1) * np.clip(thick * 1.6 - 0.4, 0, 1)
# light through the waves: a sheet of rays bent at the surface and gathered on the floor
kx, ky = np.meshgrid(np.fft.fftfreq(S, 1 / S), np.fft.fftfreq(S, 1 / S)); r = np.hypot(kx, ky); r[0, 0] = 1; amp = np.exp(-((r - 7) / 6.0) ** 2) * (r > 2) + 0.10 * np.exp(-((r - 18) / 9.0) ** 2); amp[0, 0] = 0; h = np.fft.fft2(rng.standard_normal((S, S))) * amp; sx = np.fft.ifft2(1j * kx * h).real; sy = np.fft.ifft2(1j * ky * h).real; s = np.sqrt((sx ** 2 + sy ** 2).mean()); M = 5; acc = np.zeros((S, S), np.float64)
from numpy import random as R
for i in range(M * M):
    jx, jy = rng.random((2, S, S)) - 0.5; x = np.arange(S)[None] + jx; y = np.arange(S)[:, None] + jy; u = (x + sx / s * 11.5) % S; v = (y + sy / s * 11.5) % S; iu, iv = np.floor(u).astype(int), np.floor(v).astype(int); fu, fv = u - iu, v - iv
    for a, b, k in ((0, 0, (1 - fu) * (1 - fv)), (1, 0, fu * (1 - fv)), (0, 1, (1 - fu) * fv), (1, 1, fu * fv)): np.add.at(acc, ((iv + b) % S, (iu + a) % S), k)
acc /= M * M; light = np.clip((acc - 0.35) / 3.4, 0, 1) ** 0.72; im = np.stack([lace, bubbles, light], 2); Image.fromarray((np.clip(im, 0, 1) * 255).astype(np.uint8)).save(f'{out}/sea.webp', quality=84, method=6); print('sea', os.path.getsize(f'{out}/sea.webp') // 1024, 'KB', [round(float(v), 3) for v in im.mean((0, 1))])
if len(sys.argv) > 2: Image.fromarray((np.concatenate([im[..., 0], im[..., 1], im[..., 2]], 1) * 255).astype(np.uint8)).save(sys.argv[2])
