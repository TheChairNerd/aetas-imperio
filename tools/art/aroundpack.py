# Packs the all-round photographs of around.py for the game.   python aroundpack.py <raw folder> <public folder> <set> <sides> name …
#   tex/<set>/<name>.webp: colour, `sides` pictures wide and four heights high (256 dots each).  <name>-g.webp, grey: how solid, below it how much sky.
#   <name>-n.webp, half size, grey: which way it faces, x, y, and how deep.  The same three in tex/<set>/s/ at half the size, for phones.
#   models/<set>.json: where every picture sits. Blue is left out: it follows from red in wood and from green in leaves, so its place says which of the two a dot is.
import numpy as np, json, sys, os
from PIL import Image
raw, pub, name, sides, *names = sys.argv[1:]; C = 256; sides = int(sides); os.makedirs(f'{pub}/tex/{name}/s', exist_ok=True); trees = {}
def fit(a, size, how=Image.LANCZOS): return np.stack([np.asarray(Image.fromarray(a[..., i].astype(np.float32), 'F').resize((size, size), how)) for i in range(a.shape[2])], 2)
def spread(c, a):
    """what is there bleeds outwards into the empty places; c is already multiplied by a"""
    levels = [(c, a)]
    while levels[-1][0].shape[0] > 1: n = max(1, levels[-1][0].shape[0] // 2); levels.append((fit(levels[-1][0], n, Image.BOX), fit(levels[-1][1], n, Image.BOX)))
    out = levels[-1][0] / np.maximum(levels[-1][1], 1e-4)
    for q, w in levels[-2::-1]: k = np.clip(w * 5, 0, 1); out = q / np.maximum(w, 1e-3) * k + fit(out, q.shape[0], Image.BILINEAR) * (1 - k)
    return out
srgb = lambda v: np.where(v <= 0.0031308, v * 12.92, 1.055 * np.power(np.maximum(v, 1e-6), 1 / 2.4) - 0.055); lum = lambda v: v @ np.array([0.3, 0.55, 0.15], np.float32)
total = [0, 0]
def save(a, end, q):
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)); f = f'{pub}/tex/{name}/{n}{end}.webp'; im.save(f, quality=q, method=6); s = f'{pub}/tex/{name}/s/{n}{end}.webp'; im.resize((im.width // 2, im.height // 2), Image.BOX).save(s, quality=q, method=6); a, b = os.path.getsize(f), os.path.getsize(s); total[0] += a; total[1] += b; return a
for n in names:
    J = json.load(open(f'{raw}/around/{n}.json')); Z = np.load(f'{raw}/around/{n}.npz'); own, way, face, sky = [Z[k] for k in ('own', 'way', 'face', 'sky')]; S0, rows = J['sides'], len(J['high']); step = S0 // sides; W, H = sides * C, rows * C; col = np.zeros((H, W, 3), np.float32); grey = np.zeros((H * 2, W), np.float32); h = C // 2; nor = np.zeros((rows * h * 3, sides * h), np.float32); rects = []; sums = np.zeros(4); low = []
    for r in range(rows):
        for s in range(sides):
            i = r * S0 + s * step; o = own[i].astype(np.float32); a = np.clip(o[..., 3:4], 0, 1); k = np.clip(fit(a, C), 0, 1); y, x = r * C, s * C; q = way[i].astype(np.float32); f = face[i].astype(np.float32)[..., :3]; light = lum(sky[i].astype(np.float32)[..., :3])[..., None] / np.maximum(lum(o[..., :3])[..., None], 1e-4) * a
            leafy = q[..., 1:2] / np.maximum(a, 1e-4) > 0.5; g = o[..., :3]; sums += [g[..., 2][leafy[..., 0]].sum(), g[..., 1][leafy[..., 0]].sum(), g[..., 2][~leafy[..., 0]].sum(), g[..., 0][~leafy[..., 0]].sum()]
            if r == 0:   # how high the lowest leaves hang: height of every leaf dot, from its place in the picture and its depth
                e = np.radians(J['high'][0]); cy, hh = J['rects'][i][1], J['rects'][i][3]; up = cy + hh * (1 - 2 * (np.arange(a.shape[0]) + 0.5) / a.shape[0]); at = up[:, None] * np.cos(e) + (q[..., 0] / np.maximum(a[..., 0], 1e-4) * 2 - 1) * J['R'] * np.sin(e); m = leafy[..., 0] & (a[..., 0] > 0.9); low.append(np.percentile(at[m], 2) if m.any() else -J['R'])
            two = np.concatenate([o[..., :2], q[..., 1:2]], 2); c = np.clip(spread(fit(two, C), k), 0, 1); col[y:y + C, x:x + C, :2] = srgb(c[..., :2]); col[y:y + C, x:x + C, 2] = c[..., 2]
            rest = spread(fit(np.concatenate([q[..., :1], light], 2), C), k); grey[y:y + C, x:x + C] = k[..., 0]; grey[H + y:H + y + C, x:x + C] = np.sqrt(np.clip(rest[..., 1] / 1.2, 0, 1))
            kh = np.clip(fit(a, h), 0, 1); v = spread(fit(f, h), kh) * 2 - 1; v = np.stack([v[..., 0], v[..., 2], -v[..., 1]], 2); v /= np.maximum(np.abs(v).sum(2, keepdims=True), 1e-4); p = v[..., [0, 2]]; under = v[..., 1:2] < 0; p = np.where(under, (1 - np.abs(p[..., ::-1])) * np.where(p >= 0, 1, -1), p) * 0.5 + 0.5; yy, xx = r * h, s * h; nor[yy:yy + h, xx:xx + h] = p[..., 0]; nor[rows * h + yy:rows * h + yy + h, xx:xx + h] = p[..., 1]; nor[2 * rows * h + yy:2 * rows * h + yy + h, xx:xx + h] = fit(rest[..., :1], h, Image.BOX)[..., 0]
            rects.append([round(v / J['R'], 4) for v in J['rects'][i]])
    size = [save(col, '', 84), save(grey, '-g', 72), save(nor, '-n', 86)]
    trees[n] = {'tall': J['tall'], 'mid': round(J['mid'], 4), 'R': round(J['R'], 4), 'foot': round(float(np.median(low)) / J['R'], 4), 'heart': [round(v, 3) for v in J['heart']], 'blue': [round(float(sums[0] / max(sums[1], 1e-6)), 3), round(float(sums[2] / max(sums[3], 1e-6)), 3)], 'rects': rects}; print(n, W, 'x', H, [f'{v / 1e3:.0f} KB' for v in size], trees[n]['blue'])
json.dump({'sides': sides, 'high': J['high'], 'cell': C, 'trees': trees}, open(f'{pub}/models/{name}.json', 'w'), separators=(',', ':')); print('all', round(total[0] / 1e6, 2), 'MB, small', round(total[1] / 1e6, 2), 'MB')
