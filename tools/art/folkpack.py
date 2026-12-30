"""Packs what castbake.py and folkbake.py made. Pictures: <sheet>.webp (paint with the shade of the sky in it), -n (which way each spot faces), -m (red: the
player's colour, green: metal, blue: glow), one square a figure, four side by side; ships are twice as sharp and lie one below the other.
Sheets: folk and fleet for the first four ages, folk5/fleet5 for the fifth and sixth, folk7/fleet7 for the last two; the later ones are only loaded when somebody gets there.
Bodies: public/models/<sheet>.bin, one file a sheet, and folk.json for all of them (whole numbers, 20 bytes a corner).
Afterwards run halves.py: small devices have smaller pictures.
  python tools/art/folkpack.py <public folder> <raw folder> [<raw folder> ...]      later folders win
  python tools/art/folkpack.py --add fleetsub <public folder> <raw folder>      adds the figures of one folder, with pictures of their own; all others stay as they are"""
import sys, os, json, glob, numpy as np
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import host
more = sys.argv[2] if sys.argv[1] == '--add' else ''; pub, *raws = sys.argv[3 if more else 1:]; FILE = {}
for r in raws:
    for f in glob.glob(f'{r}/*.npz'): FILE[os.path.basename(f)[:-4]] = f
names = [n for n in sorted(FILE) if n in host.R or any(n in L for L in host.OLD.values())]; srgb = lambda c: np.where(c <= 0.0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - 0.055)
def grow(a, on, n):
    a, on = a.copy(), on.copy()
    for _ in range(n):
        s = np.zeros_like(a); k = np.zeros(on.shape)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (1, -1), (-1, 1), (-1, -1)): q = np.roll(on, (dy, dx), (0, 1)); s += np.roll(a, (dy, dx), (0, 1)) * q[..., None]; k += q
        new = ~on & (k > 0); a[new] = s[new] / k[new][:, None]; on |= new
    if (~on).any(): a[~on] = a[on].mean(0)
    return a
def fit(a, size):      # pictures of another size than their sheet (first tries)
    k = a.shape[0] // size; return a if k == 1 else a.reshape(size, k, size, k, -1).mean((1, 3)) if k > 1 else a.repeat(size // a.shape[0], 0).repeat(size // a.shape[0], 1)
SHEET, BLOBS, info = {}, {}, json.load(open(f'{pub}/models/folk.json'))['figures'] if more else {}
def put(a):
    blob.extend(np.ascontiguousarray(a).tobytes()); blob.extend(b'\0' * (-len(blob) % 4))
for n in names:
    kind, age, big = host.about(n); sheet = more or ('fleet' if big else 'folk') + ('' if age < 5 else '5' if age < 7 else '7'); blob = BLOBS.setdefault(sheet, bytearray()); size = 1024 if big else 512; C, NN, MM = SHEET.setdefault(sheet, ([], [], [])); z = np.load(FILE[n]); P = {k: fit(z[k].astype(np.float32), size) for k in ('paint', 'mask', 'normal', 'sky')}; on = (P['paint'][..., 3] > 0.5) & (P['normal'][..., 3] > 0.5); sky = P['sky'][..., :3].mean(-1); glow = P['mask'][..., 2:3]
    k = np.clip(sky / np.percentile(sky[on], 90), 0, 1.15); k = 0.30 + 0.70 * k ** 1.2; c = P['paint'][..., :3] * np.where(glow > 0.5, 1, k[..., None]); g = P['normal'][..., :3] * 2 - 1; g = np.stack([g[..., 0], g[..., 2], -g[..., 1]], -1); g /= np.linalg.norm(g, axis=-1, keepdims=True) + 1e-6
    C.append((np.clip(srgb(grow(c, on, 12)), 0, 1) * 255 + 0.5).astype(np.uint8)[::-1]); g = grow(g, on, 12); g /= np.linalg.norm(g, axis=-1, keepdims=True) + 1e-6; NN.append(((g * 0.5 + 0.5) * 255 + 0.5).astype(np.uint8)[::-1]); MM.append((np.clip(grow(P['mask'][..., :3], on, 12), 0, 1) * 255 + 0.5).astype(np.uint8)[::-1])
    V, N, UV, T = z['V'], z['N'], z['UV'], z['T']
    if 'J1' in z.files: J1, J2 = z['J1'].astype(float), z['J2'].astype(float)
    else: J = z['J'].astype(int); J1 = np.column_stack([z['pivot'][J], [host.ROLE[str(r)] for r in z['roles'][J]]]).astype(float); J2 = np.column_stack([np.ones(len(J)), np.zeros((len(J), 3))])      # stiff limbs
    if (np.abs(J1[:, 3] - host.ROLE['pike']) < 0.5).any(): J1[np.abs(J1[:, 3] - host.ROLE['arm']) < 0.5, 3] = 19      # this arm carries a spear and moves differently
    own = (J1[:, 3] > 15.5) & (J1[:, 3] < 17.5); W = np.where(own[:, None], [1.0, 1.0], J2[:, :2]); table = np.round(np.column_stack([J1[:, 3], J1[:, :3], np.where(own[:, None], J2[:, :2], 0), J2[:, 2:]]), 4) + 0.0; table, ix = np.unique(table, axis=0, return_inverse=True); ix = ix.ravel(); assert len(table) < 256 and len(V) < 65536, n
    m = float(np.abs(V).max()); at = len(blob); put(np.round(V / m * 32767).astype('<i2')); put(np.round(N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-9) * 127).astype('i1')); put(np.round(np.stack([UV[:, 0], 1 - UV[:, 1]], 1).clip(0, 1) * 65535).astype('<u2')); put(ix.astype('u1')); put(np.round(W[:, 0].clip(0, 1) * 255).astype('u1')); put(np.round(W[:, 1].clip(-1, 1) * 127).astype('i1')); put(T.astype('<u2'))
    info[n] = dict(at=at, corners=len(V), triangles=len(T), size=round(m, 5), kind=kind, sheet=sheet, layer=len(C) - 1, joints=[[float(x) for x in q] for q in table])
os.makedirs(f'{pub}/tex', exist_ok=True)
def save(job):
    a, f, q, c = job; a = a + [np.zeros_like(a[0])] * (-len(a) % c); Image.fromarray(np.concatenate([np.concatenate(a[i:i + c], 1) for i in range(0, len(a), c)])).save(f'{pub}/tex/{f}.webp', quality=q, method=5); return f, len(a), os.path.getsize(f'{pub}/tex/{f}.webp') // 1024, 'KB'
with ThreadPoolExecutor(6) as pool: [print(*r) for r in pool.map(save, [(a, f, q, 1 if k.startswith('fleet') else 4) for k, L in SHEET.items() for a, f, q in zip(L, (k, k + '-n', k + '-m'), (86, 88, 80))])]
os.makedirs(f'{pub}/models', exist_ok=True); [open(f'{pub}/models/{s}.bin', 'wb').write(b) for s, b in BLOBS.items()]; json.dump(dict(figures=info), open(f'{pub}/models/folk.json', 'w'), separators=(',', ':')); print(len(names), 'figures', sum(map(len, BLOBS.values())) // 1024, 'KB,', sum(i['triangles'] for i in info.values()), 'triangles')
