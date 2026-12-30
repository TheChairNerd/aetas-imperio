"""The stone of the cliffs. Three photographs of eroded walls (wall3-5.webp: made here with Qwen Image Edit, Apache 2.0, from words alone) are cut
into one long wall that repeats without a seam, from its broken rim down to the rubble at its foot, and evened out so that every land can tint it.
  python pack.py <public/tex> [preview.jpg]    crag.webp: colour round middle grey    crag-n.webp: r g = slope, b = how deep"""
import sys, os, numpy as np
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); out = sys.argv[1]; H, W, LAP = 512, 2048, 150
# where the wall lies in each photograph: left, top (just above the rim), right, bottom (in the rubble)
CUT = {'wall3': (0, 268, 1328, 1130), 'wall4': (0, 262, 1328, 1150), 'wall5': (60, 262, 1328, 1130)}
def blur(a, ry, rx=None):
    rx = rx or ry; h, w = a.shape[:2]; p = min(h, w) // 2; b = np.pad(a, ((p, p), (0, 0)) + ((0, 0),) * (a.ndim - 2), 'reflect'); fy, fx = np.fft.fftfreq(b.shape[0]), np.fft.fftfreq(w); k = np.exp(-2 * np.pi ** 2 * ((ry * fy[:, None]) ** 2 + (rx * fx[None]) ** 2)); k = k if a.ndim == 2 else k[..., None]; return np.fft.ifft2(np.fft.fft2(b, axes=(0, 1)) * k, axes=(0, 1)).real[p:p + h].astype(np.float32)
each = (W + 3 * LAP) // 3 + 1; parts = [np.asarray(Image.open(f'{here}/{k}.webp').convert('RGB').crop(b).resize((each, H), Image.LANCZOS), np.float32) / 255 for k, b in CUT.items()]
def join(a, b):
    """Lays b over the end of a along the way where the two differ least."""
    A, B = a[:, -LAP:], b[:, :LAP]; d = ((A - B) ** 2).sum(2); c = d.copy()
    for y in range(1, H): l = c[y - 1]; c[y] += np.minimum(np.minimum(np.roll(l, 1), l), np.roll(l, -1))
    x = int(np.argmin(c[-1])); way = [x]
    for y in range(H - 2, -1, -1): r = range(max(0, x - 1), min(LAP, x + 2)); x = min(r, key=lambda q: c[y][q]); way.append(x)
    way = np.array(way[::-1]); m = np.clip((np.arange(LAP)[None] - way[:, None]) / 5 + 0.5, 0, 1)[..., None]; return np.concatenate([a[:, :-LAP], A * (1 - m) + B * m, b[:, LAP:]], 1)
c = join(join(parts[0], parts[1]), parts[2]); n = c.shape[1]; c = np.roll(join(c[:, n // 2:], c[:, :n // 2]), 0, 1); c = np.asarray(Image.fromarray((c * 255).clip(0, 255).astype(np.uint8)).resize((W, H), Image.LANCZOS), np.float32) / 255
g = c @ np.array([0.3, 0.59, 0.11], np.float32); sky = np.clip((g - 0.90) / 0.05, 0, 1) * (np.arange(H)[:, None] < 90); g = np.where(sky > 0.5, 0.62, g); even = blur(g, 70, 70); keep = 0.55; m = (c * keep + g[..., None] * (1 - keep)) / np.maximum(even, 0.06)[..., None]; m = 0.5 + (m / m.mean() * 0.5 - 0.5) * 1.12
# dark is deep: gullies between the ribs, gaps between the blocks
l = g / np.maximum(even, 0.06); h = blur(l, 1.2) * 0.5 + blur(l, 4) * 0.8 + blur(l, 12) * 0.6; lo, hi = np.percentile(h, [2, 98]); h = np.clip((h - lo) / (hi - lo), 0, 1); s = blur(h, 0.8); gx, gy = (np.roll(s, -1, 1) - np.roll(s, 1, 1)) * 5.0, (np.roll(s, 1, 0) - np.roll(s, -1, 0)) * 5.0; gy[0] = gy[-1] = 0; q = np.sqrt(gx ** 2 + gy ** 2 + 1)
put = lambda a, f, k: Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)).save(f'{out}/{f}.webp', quality=k, method=6); put(m, 'crag', 86); put(np.dstack([-gx / q * 0.5 + 0.5, -gy / q * 0.5 + 0.5, h]), 'crag-n', 88); print([(f, os.path.getsize(f'{out}/{f}.webp') // 1024) for f in ('crag', 'crag-n')], m.shape, m.mean((0, 1)))
if len(sys.argv) > 2: v = np.concatenate([np.clip(m, 0, 1), np.repeat(h[..., None], 3, 2)], 0); Image.fromarray((np.roll(v, 700, 1) * 255).astype(np.uint8)).save(sys.argv[2])
