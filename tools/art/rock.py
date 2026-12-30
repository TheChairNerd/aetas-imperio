# The wall of a cliff: a photograph of layered rock (Rock051, ambientCG, CC0), evened out so that the game can tint it. Nothing is downloaded.
#   python tools/art/rock.py textures/ground public/tex
#   cliff.webp  colour round middle grey     cliff-n.webp  r g = slope, b = how deep
import sys, os, numpy as np
from PIL import Image
src, out = sys.argv[1:3]; S = 512; c = np.asarray(Image.open(f'{src}/rock_color.jpg').convert('RGB'), np.float32) / 255; n = np.asarray(Image.open(f'{src}/rock_nr.jpg').convert('RGB'), np.float32) / 255
def blur(a, r): k = np.fft.fftfreq(S); return np.fft.ifft2(np.fft.fft2(a) * np.exp(-2 * (np.pi * r) ** 2 * (k[None] ** 2 + k[:, None] ** 2))).real.astype(np.float32)
g = c @ np.array([0.3, 0.59, 0.11], np.float32); even = blur(g, 90); keep = 0.42; m = c * keep + g[..., None] * (1 - keep); m = m / np.maximum(even, 0.05)[..., None]; m = 0.5 + (m / m.mean() * 0.5 - 0.5) * 1.25
# height from the slopes, the way a ball would see them: solved in waves (Frankot and Chellappa)
sx, sy = (n[..., 0] - 0.5) * 2, (n[..., 1] - 0.5) * 2; kx, ky = np.meshgrid(np.fft.fftfreq(S) * 2 * np.pi, np.fft.fftfreq(S) * 2 * np.pi); q = kx ** 2 + ky ** 2; q[0, 0] = 1; h = np.fft.ifft2((-1j * kx * np.fft.fft2(-sx) - 1j * ky * np.fft.fft2(sy)) / q).real.astype(np.float32); h -= blur(h, 40); lo, hi = np.percentile(h, [2, 98]); h = np.clip((h - lo) / (hi - lo), 0, 1); m *= (0.72 + 0.5 * h)[..., None]; m = m / m.mean() * 0.5
put = lambda a, f, k: Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)).save(f'{out}/{f}.webp', quality=k, method=6); put(m, 'cliff', 86); put(np.dstack([n[..., 0], n[..., 1], h]), 'cliff-n', 88); print([(f, os.path.getsize(f'{out}/{f}.webp') // 1024) for f in ('cliff', 'cliff-n')], m.mean((0, 1)), n.mean((0, 1)))
if len(sys.argv) > 3: Image.fromarray((np.concatenate([np.clip(m, 0, 1), np.repeat(h[..., None], 3, 2)], 1) * 255).astype(np.uint8)).save(sys.argv[3])
