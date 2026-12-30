# Lays the photographed trees into sheets for the game. python woodpack.py <raw folder> <public folder> [cell] [turn] [set, as in grow.cjs: woods, jungle …]
#   turn 1 to 7: the same trees seen from further round (woods.py with TURNS): woods1.webp …, models/woods1.json; only fetched when somebody turns the camera that far
#   woods.webp colour (kept to the very edge), woods-l.webp sun, sky, depth, woods-m.webp cut-out, leaf or wood, facing up, woods-s.webp what the sun sees, models/woods.json
import numpy as np, json, sys, os, glob
from PIL import Image
raw, pub = sys.argv[1:3]; C = int(sys.argv[3]) if len(sys.argv) > 3 else 384; turn = int(sys.argv[4]) if len(sys.argv) > 4 else 0; tag = str(turn or ''); name = sys.argv[5] if len(sys.argv) > 5 else 'woods'; order = json.load(open(raw + '/order.json')); jobs = []
for n in order:
    J = json.load(open(f'{raw}/shot{tag}/{n}.json')); Z = np.load(f'{raw}/shot{tag}/{n}.npz')
    for what in ('full', 'wood'):
        if what + '-look' in J['views'] and (what == 'full' or name == 'woods'): jobs.append((n, what, J, Z))  # nothing loses its leaves in the rain forest
cols = int(np.ceil(np.sqrt(len(jobs)))); rows = -(-len(jobs) // cols); A = np.zeros((rows * C, cols * C, 3), np.float32); L = A.copy(); M = A.copy(); s = C // 2; Sm = np.zeros((rows * s, cols * s, 3), np.float32); out = {}
def fit(a, size, how=None): return np.stack([np.asarray(Image.fromarray(a[..., i].astype(np.float32), 'F').resize((size, size), how or (Image.LANCZOS if a.shape[0] > size else Image.BICUBIC))) for i in range(a.shape[2])], 2)
def spread(c, a):
    """colour bleeds outwards from what is there: c is already multiplied by a"""
    levels = [(c, a)]
    while levels[-1][0].shape[0] > 1: n = max(1, levels[-1][0].shape[0] // 2); levels.append((fit(levels[-1][0], n, Image.BOX), fit(levels[-1][1], n, Image.BOX)))
    out = levels[-1][0] / np.maximum(levels[-1][1], 1e-4)
    for q, w in levels[-2::-1]: k = np.clip(w * 5, 0, 1); out = np.clip(q / np.maximum(w, 1e-3), 0, 8) * k + fit(out, q.shape[0], Image.BILINEAR) * (1 - k)
    return out
lum = lambda v: v @ np.array([0.3, 0.55, 0.15], np.float32)
# One dot that is not a number would spread until the whole picture is black: such dots count as empty.
for i, (n, what, J, Z) in enumerate(jobs):
    own, sun, sky, way = [np.nan_to_num(Z[f'{what}-look-{k}'].astype(np.float32), posinf=0, neginf=0) for k in ('own', 'sun', 'sky', 'way')]; a = np.clip(own[..., 3:4], 0, 1); x, y = i % cols * C, i // cols * C
    lo = lum(own[..., :3])[..., None]; li = np.concatenate([lum(sun[..., :3])[..., None] / np.maximum(lo, 1e-4), lum(sky[..., :3])[..., None] / np.maximum(lo, 1e-4)], 2) * a  # how much light arrives, whatever the colour
    col = spread(fit(own[..., :3], C), np.clip(fit(a, C), 0, 1)); light = spread(fit(np.concatenate([li, way[..., 0:1]], 2), C), np.clip(fit(a, C), 0, 1)); w = spread(fit(way[..., 1:3], C), np.clip(fit(a, C), 0, 1))
    A[y:y + C, x:x + C] = np.clip(col, 0, 1); L[y:y + C, x:x + C] = np.stack([np.sqrt(np.clip(light[..., 0] / 1.5, 0, 1)), np.sqrt(np.clip(light[..., 1] / 1.2, 0, 1)), np.clip(light[..., 2], 0, 1)], 2); M[y:y + C, x:x + C] = np.clip(np.stack([fit(a, C)[..., 0], w[..., 1], w[..., 0]], 2), 0, 1)
    if turn: out.setdefault(n, {})[what] = J['views'][what + '-look']; continue
    sw = Z[f'{what}-sun-way'].astype(np.float32); sa = np.clip(fit(sw[..., 3:4], s), 0, 1); k = spread(fit(sw[..., 2:3], s), sa); xs, ys = i % cols * s, i // cols * s; Sm[ys:ys + s, xs:xs + s] = np.clip(np.stack([sa[..., 0], k[..., 0], sa[..., 0] * 0], 2), 0, 1)
    v = J['views']; o = out.setdefault(n, {'species': J['species'], 'tall': J['tall'], 'needle': J['needle']}); o[what] = {'cell': i, 'look': v[what + '-look'], 'sun': v[what + '-sun']}
srgb = lambda v: np.where(v <= 0.0031308, v * 12.92, 1.055 * np.power(np.maximum(v, 1e-6), 1 / 2.4) - 0.055); put = lambda a, name, q: Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)).save(f'{pub}/tex/{name}.webp', quality=q, method=5)
put(srgb(A), name + tag, 84 if not turn else 80); put(L, f'{name}{tag}-l', 82 if not turn else 76); put(M, f'{name}{tag}-m', 88 if not turn else 82); r = lambda o: {k: r(v) for k, v in o.items()} if isinstance(o, dict) else [r(v) for v in o] if isinstance(o, list) else round(o, 4) if isinstance(o, float) else o
if turn: json.dump({'looks': r([out[n].get(what) for n, what, *_ in jobs])}, open(f'{pub}/models/{name}{turn}.json', 'w'), separators=(',', ':')); print(turn, len(jobs), 'pictures', [f"{os.path.basename(f)} {os.path.getsize(f) / 1e6:.1f} MB" for f in glob.glob(f'{pub}/tex/{name}{turn}*')]); sys.exit()
put(Sm, name + '-s', 85); json.dump({'cols': cols, 'rows': rows, 'trees': r(out)}, open(f'{pub}/models/{name}.json', 'w'), separators=(',', ':')); print(len(jobs), 'pictures', cols, 'x', rows, A.shape, [f"{os.path.basename(f)} {os.path.getsize(f) / 1e6:.1f} MB" for f in glob.glob(f'{pub}/tex/{name}*')])
