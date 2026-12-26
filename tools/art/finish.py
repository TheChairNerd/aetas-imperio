"""Turns the raw bakes of bake.py into what the game loads, at full and at half size:
  python tools/art/finish.py <raw folder> public/models [look-type ...]
<name>.webp    the paint, without any light       <name>-l.webp  one grey picture: sky light, sunlight, then at half size team cloth | glow
<name>.json    the shell: corners, directions, places on the picture, sway of flags; greenery, smoke and fire"""
import sys, os, json, base64, glob
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter
def b64(a): return base64.b64encode(a.tobytes()).decode()
def one(job):
    raw, out, name = job; z = np.load(f'{raw}/{name}.npz'); info = json.load(open(f'{raw}/{name}.json')); hit = z['mask'][..., 2] > 0.6; S = hit.shape[0]; _, (iy, ix) = distance_transform_edt(~hit, return_indices=True); fill = lambda a: np.nan_to_num(a.astype(np.float32))[iy, ix]
    paint, mask, sun, sky, bounce = (fill(z[n]) for n in ('paint', 'mask', 'sun', 'sky', 'bounce')); team, glow = mask[..., 0], mask[..., 1]
    light = sky + bounce * 1.5; light = light + 0.11 * np.exp(-light * 4); light = light * (1 - glow) + glow * 1.0; paint = np.clip(paint, 0, 1); srgb = np.where(paint <= 0.0031308, paint * 12.92, 1.055 * paint ** (1 / 2.4) - 0.055); e = lambda a: np.clip(np.sqrt(np.clip(a, 0, None)) * 255 + 0.5, 0, 255).astype(np.uint8); small = lambda a, s: np.asarray(Image.fromarray(a).resize((s, s), Image.BOX))
    A, B, C, G, T = (srgb * 255 + 0.5).astype(np.uint8), e(light / 1.5), e(sun), e(glow ** 2), e(team ** 2); size = 0
    for folder, s, q in ((out, S, 88), (out + '/half', S // 2, 86)):
        os.makedirs(folder, exist_ok=True); Image.fromarray(A).resize((s, s), Image.BOX).save(f'{folder}/{name}.webp', quality=q, method=5); h = s // 2; pair = np.concatenate([small(T, h), small(G, h)], 1); Image.fromarray(np.concatenate([small(B, s), small(C, s), pair])).save(f'{folder}/{name}-l.webp', quality=q, method=5); size += os.path.getsize(f'{folder}/{name}.webp') + os.path.getsize(f'{folder}/{name}-l.webp')
    V, NO, UV, T_, way = z['V'], z['NO'], z['UV'], z['T'], np.stack([z['WV'], z['FD']], 1); r = lambda v: [round(c, 3) if isinstance(c, float) else c for c in v]
    json.dump(dict(n=len(V), pos=b64(np.round(V * 4096).astype('<i2')), nor=b64(np.round(NO * 127).astype('i1')), uv=b64(np.round(UV * 65535).astype('<u2')), way=b64(np.round(way * 255).astype('u1')), tri=b64(T_.astype('<u2')), tall=round(info['tall'], 3), smoke=[r(v) for v in info['smoke']], fire=[r(v) for v in info['fire']], green=[r(v) for v in info['green']]), open(f'{out}/{name}.json', 'w'), separators=(',', ':'))
    return f"{name}: light 5/50/95% {np.percentile(light[hit], [5, 50, 95]).round(2)}, sun 50/95/max {np.percentile(sun[hit], [50, 95]).round(2)} {sun.max():.2f}, filled {(hit.mean() * 100):.0f}% of the picture, {len(T_)} triangles, {size // 1024} KB for both sizes"
if __name__ == '__main__':
    raw, out = sys.argv[1:3]; names = sys.argv[3:] or sorted(os.path.basename(f)[:-4] for f in glob.glob(f'{raw}/*.npz')); os.makedirs(out, exist_ok=True)
    with ProcessPoolExecutor(min(8, len(names))) as ex:
        for r in ex.map(one, [(raw, out, n) for n in names]): print(r, flush=True)
