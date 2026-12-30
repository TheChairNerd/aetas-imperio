"""Packs the realistic surfaces of buildings, ground and greenery. Sources: a folder of photographed surfaces (ambientCG and Poly Haven, CC0; our own
pictures) and surfaces laid out here and turned into photographs on our own graphics card (tools/art/skins). Nothing is downloaded.
  python tools/art/textures.py textures public/tex
build.webp / build-n.webp    one 512 px layer under the other. Colour is stored around middle grey, so a building can tint it; normals: r g = slope, b = how deep
ground.webp / ground-n.webp  the same for the land, in its own colours"""
import os, sys
import numpy as np
from PIL import Image, ImageFilter
src, out = sys.argv[1:3]; S = 512; os.makedirs(out, exist_ok=True); rng = np.random.default_rng(7)
load = lambda f, s=S: np.asarray(Image.open(f'{src}/{f}').convert('RGB').resize((s, s), Image.LANCZOS), np.float32) / 255
def blur(a, r):
    t = np.tile(a, (3, 3) + (1,) * (a.ndim - 2)); im = [Image.fromarray(np.clip(c * 255, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)) for c in (np.moveaxis(t, -1, 0) if a.ndim == 3 else [t])]
    b = np.stack([np.asarray(i, np.float32) / 255 for i in im], -1)[S:2 * S, S:2 * S]; return b if a.ndim == 3 else b[..., 0]
def slope(h, k):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; l = np.sqrt(dx * dx + dy * dy + 1); return np.dstack([0.5 - dx / l / 2, 0.5 + dy / l / 2])
def noise(f, seed):
    r = np.random.default_rng(seed); v = np.zeros((S, S), np.float32); k = 1; t = 0
    for o in range(5):
        n = f * 2 ** o
        if n > S // 2: break
        g = r.random((n, n), np.float32); im = Image.fromarray((np.tile(g, (3, 3)) * 255).astype(np.uint8)).resize((3 * S, 3 * S), Image.BICUBIC); v += np.asarray(im, np.float32)[S:2 * S, S:2 * S] / 255 * k; t += k; k *= 0.5
    return v / t
grey = lambda c: c @ np.array([0.3, 0.59, 0.11], np.float32)
def layer(c, h=None, bump=3.0, keep=0.55, even=70, gain=1.0):
    """Evens out large stains, moves the mean to 0.5 and keeps some of the photograph's own colour."""
    c = c / np.maximum(blur(c, even), 0.05) * c.mean((0, 1)); m = grey(c); c = c * keep + m[..., None] * (1 - keep); c = 0.5 + (c / c.mean() * 0.5 - 0.5) * gain; h = grey(c) if h is None else h; lo, hi = np.percentile(h, [2, 98]); h = np.clip((h - lo) / (hi - lo + 1e-6), 0, 1)
    return np.clip(c, 0, 1), np.dstack([slope(h, bump), h])

def thatch():
    y, x = np.mgrid[0:S, 0:S].astype(np.float32); h = np.zeros((S, S), np.float32)
    for i in range(5200):
        x0, y0, l, w = rng.integers(S), rng.integers(S), rng.integers(50, 130), rng.uniform(0.8, 2.0); lean = rng.normal(0, 0.07); v = rng.uniform(0.35, 1); ys = np.arange(l); xs = x0 + lean * ys + rng.normal(0, 0.3)
        for d in range(-1, 2): p = (np.round(xs + d).astype(int)) % S; q = (y0 + ys) % S; h[q, p] = np.maximum(h[q, p] * 0.72, v * np.exp(-(d / w) ** 2) * (0.55 + 0.45 * ys / l))
    step = (y % 128) / 128; h = h * 0.75 + step ** 3 * 0.35; c = np.dstack([0.74 * np.ones_like(h), 0.62 * np.ones_like(h), 0.40 * np.ones_like(h)]) * (0.35 + 0.85 * h)[..., None] * (0.8 + 0.4 * noise(6, 3))[..., None]; c *= np.where(step > 0.95, 0.55, 1)[..., None]; return c, h
def tiles():
    n, m = 8, 6; y, x = np.mgrid[0:S, 0:S].astype(np.float32); u = x / S * n; v = y / S * m; i, j = np.floor(u).astype(int), np.floor(v).astype(int); fu, fv = u - i, v - j; r = rng.random((m, n)); r2 = rng.random((m, n)); cover = np.sqrt(np.maximum(0, 1 - ((fu - 0.5) / 0.36) ** 2)); trough = 0.30 * ((fu - 0.5) / 0.5) ** 2; h = np.maximum(cover * 0.9, trough) * (0.72 + 0.28 * fv); lip = np.clip((fv - 0.93) / 0.07, 0, 1); k = r[j % m, i % n]; k2 = r2[j % m, i % n]
    c = np.dstack([0.66 + 0.18 * k, 0.35 + 0.14 * k * k2, 0.22 + 0.10 * k2]) * (0.42 + 0.72 * h)[..., None] * (1 - lip * 0.55)[..., None]; g = noise(9, 5); f = noise(128, 6); c = c * (0.62 + 0.5 * g + 0.30 * f)[..., None]; h = h * (0.93 + 0.14 * f); moss = np.clip((noise(5, 9) - 0.58) * 5, 0, 1)[..., None] * 0.5; return c * (1 - moss) + np.array([0.33, 0.35, 0.18]) * (0.5 + h)[..., None] * moss, h * 0.85 + g * 0.15
def felt():
    g = noise(30, 11); f = noise(120, 12); y = np.mgrid[0:S, 0:S][0].astype(np.float32); seam = np.exp(-(((y % 256) - 128) / 5) ** 2); h = g * 0.5 + f * 0.5 - seam * 0.5; c = np.dstack([0.82, 0.76, 0.64]) * (0.72 + 0.35 * g + 0.15 * f)[..., None] * (1 - seam * 0.35)[..., None]; return c, h

# ── drawn here for the later ages: bricks, slates, clay tiles, concrete, sheet metal. They throw their own dice, so that the layers before them stay as they are ──
def courses(n, m, seed, shift=0.5, joint=(2.2, 2.2), wild=0.0):
    """Rows of pieces, n in a row and m rows: how far each point is from the edge of its piece, where in the piece it lies, and three dice for every piece."""
    r = np.random.default_rng(seed); y, x = np.mgrid[0:S, 0:S].astype(np.float32); v = y / S * m; j = np.floor(v).astype(int); u = x / S * n + (j % 2) * shift; w = r.uniform(-wild, wild, (m, n)); i = np.floor(u).astype(int) % n; f = u - np.floor(u); lo = np.maximum(w[j, i], 0) * 0; f = f - lo
    left = w[j, i]; right = 1 + w[j, (i + 1) % n]; back = f < left; i2 = np.where(back, (i - 1) % n, np.where(f > right, (i + 1) % n, i)); f2 = np.where(back, f + 1, np.where(f > right, f - 1, f)); L = w[j, i2]; R = 1 + w[j, (i2 + 1) % n]; g = (f2 - L) / (R - L); fv = v - j; d = np.minimum(np.minimum(f2 - L, R - f2) * S / n / joint[0], np.minimum(fv, 1 - fv) * S / m / joint[1]); dice = r.random((3, m, n)); return np.clip(d, 0, 1), g, fv, dice[:, j, i2]
def brick():
    d, u, v, (a, b, c) = courses(8, 20, 21, joint=(2.6, 2.4)); g = noise(10, 22); f = noise(128, 23); face = np.clip(d * 1.0, 0, 1) ** 0.7; burnt = (c > 0.88) * 0.19; pale = (c < 0.12) * 0.11; k = 0.60 + 0.26 * a - burnt + pale + 0.18 * (g - 0.5) + 0.26 * (f - 0.5); col = np.dstack([k * (1.10 + 0.10 * b), k * (0.84 + 0.10 * a), k * (0.72 + 0.14 * a)]); lime = np.dstack([0.80, 0.77, 0.70]) * (0.78 + 0.3 * f)[..., None]; m = face[..., None]
    return lime * (1 - m) + col * m, face * (0.66 + 0.18 * a + 0.16 * f) + (1 - face) * 0.12 * f
def slate():
    d, u, v, (a, b, c) = courses(9, 12, 31, joint=(1.5, 1.2), wild=0.13); g = noise(24, 32); f = noise(128, 33); lip = np.clip((v - 0.90 - 0.05 * b) / 0.08, 0, 1); k = (0.46 + 0.34 * a + 0.12 * (c > 0.88) + 0.20 * (g - 0.5) + 0.22 * (f - 0.5)) * (0.80 + 0.26 * v) * (0.35 + 0.65 * d) * (1 - 0.62 * lip); warm = (b - 0.5)[..., None] * np.array([0.10, 0.0, -0.10]); moss = np.clip((noise(6, 34) - 0.60) * 4, 0, 1)[..., None] * 0.35
    return (k[..., None] * (1 + warm)) * (1 - moss) + np.array([0.42, 0.46, 0.26]) * k[..., None] * 1.3 * moss, (0.30 + 0.55 * v + 0.12 * a) * (0.45 + 0.55 * d) * (1 - lip * 0.8) + 0.08 * f
def clay():
    n, m = 8, 7; r = np.random.default_rng(41); y, x = np.mgrid[0:S, 0:S].astype(np.float32); u = x / S * n; v = y / S * m; i, j = np.floor(u).astype(int) % n, np.floor(v).astype(int); fu, fv = u - np.floor(u), v - j; a, b, c = r.random((3, m, n))[:, j, i]; f = noise(128, 42); g = noise(12, 43)
    top = np.sqrt(np.maximum(0, 1 - ((fu - 0.5) / (0.40 - 0.03 * fv)) ** 2)); h = np.maximum(top * (0.62 + 0.38 * fv), 0.16 * (np.abs(fu - 0.5) * 2) ** 2); lip = np.clip((fv - 0.91) / 0.05, 0, 1); k = (0.62 + 0.24 * a - 0.22 * (c > 0.90)) * (0.24 + 0.82 * h) * (1 - 0.5 * lip * (top < 0.05)) * (0.86 + 0.28 * f) * (0.86 + 0.28 * g); col = np.dstack([k * 1.10, k * (0.84 + 0.12 * b), k * (0.70 + 0.16 * b)]); return col, h * 0.95 + 0.05 * f
def concrete():
    p = grey(load('concrete-formwork/color.jpg')); p = p / np.maximum(blur(p, 60), 0.05) * 0.55; q = grey(load('concrete-grey/color.jpg')); y, x = np.mgrid[0:S, 0:S].astype(np.float32); r = np.random.default_rng(51); run = np.zeros((S, S), np.float32)
    for i in range(46): x0, w, k, t = r.integers(S), r.uniform(3, 16), r.uniform(0.05, 0.22), r.uniform(0.3, 1); q0 = np.minimum(np.abs(x - x0), S - np.abs(x - x0)); run += np.exp(-(q0 / w) ** 2) * k * np.clip(1 - (y / S) / t, 0, 1)
    k = p * 0.86 + 0.14 * q / q.mean() * 0.55 - run * 0.5 + 0.12 * (noise(5, 52) - 0.5); return np.dstack([k * 1.02, k, k * 0.96]), np.clip(p * 1.2 - run * 0.1, 0, 1)
def metal():
    y, x = np.mgrid[0:S, 0:S].astype(np.float32); n, m = 4, 2; u, v = x / S * n, y / S * m; j = np.floor(v).astype(int); u = u + (j % 2) * 0.5; fu, fv = u - np.floor(u), v - j; du, dv = np.minimum(fu, 1 - fu) * S / n, np.minimum(fv, 1 - fv) * S / m; seam = np.clip(1 - np.minimum(du, dv) / 2.2, 0, 1); a = np.random.default_rng(61).random((m, n))[j, np.floor(u).astype(int) % n]
    near = np.minimum(np.abs(du - 9), np.abs(dv - 9)); along = np.where(np.abs(du - 9) < np.abs(dv - 9), y, x) % 21.333 - 10.667; rivet = np.clip(1.4 - np.hypot(near, along) / 2.4, 0, 1) * (np.minimum(du, dv) > 5); g = noise(7, 62); f = noise(100, 63); rust = np.clip((noise(9, 64) - 0.60) * 4, 0, 1) * np.clip(1 - np.minimum(du, dv) / 46, 0, 1); k = 0.60 + 0.07 * (a - 0.5) + 0.14 * (g - 0.5) + 0.07 * (f - 0.5) - 0.36 * seam + 0.10 * rivet
    return np.dstack([k * (1 + 0.20 * rust), k * (1 - 0.10 * rust), k * (1 - 0.34 * rust)]), 0.55 - 0.5 * seam + 0.42 * rivet + 0.04 * f

# ── photographs of roofs, bricks and pavements: a picture generator turned the layouts above, laid two by two, into photographs (Qwen Image Edit, Apache 2.0;
# prompts in tools/art/skins/README.md). Because the layout repeats inside the picture, a square of one period with softly joined edges repeats without a seam ──
def voronoi(n, seed, jitter=0.8, squash=1.0, m=None):
    r=np.random.default_rng(seed); m=m or n; y,x=np.mgrid[0:S,0:S].astype(np.float32); P=np.array([((i+0.5*(j%2)+0.5+r.uniform(-.5,.5)*jitter)/n%1*S,(j+0.5+r.uniform(-.5,.5)*jitter)/m*S) for j in range(m) for i in range(n)],np.float32)
    d=np.stack([np.hypot(np.minimum(abs(x-px),S-abs(x-px))*n/m*squash,np.minimum(abs(y-py),S-abs(y-py))) for px,py in P]); o=np.argsort(d,0)[:2]; d1=np.take_along_axis(d,o[:1],0)[0]; d2=np.take_along_axis(d,o[1:2],0)[0]; return d1,d2,o[0]
def barrel():
    n,m=8,7; y,x=np.mgrid[0:S,0:S].astype(np.float32); u=x/S*n; v=y/S*m; i,j=np.floor(u).astype(int)%n,np.floor(v).astype(int); fu,fv=u-np.floor(u),v-j; a,b,c=np.random.default_rng(41).random((3,m,n))[:,j,i]; top=np.sqrt(np.maximum(0,1-((fu-0.5)/0.41)**2)); lip=np.clip((fv-0.90)/0.03,0,1)*np.clip((0.96-fv)/0.03,0,1); k=(0.60+0.22*a)*np.where(top>0.02,0.45+0.6*top,0.22)*(1-0.6*lip); return np.dstack([k*1.05,k*(0.62+0.1*b),k*(0.45+0.12*b)]),top
def cobble():
    d1,d2,i=voronoi(10,71,0.45); r=np.random.default_rng(72).random((200,3)); e=np.clip((d2-d1)/16,0,1); h=np.sqrt(np.clip((e-0.22)/0.78,0,1)); k=0.40+0.10*r[i,0]; c=np.dstack([k*(1.04+0.04*r[i,1]),k,k*(0.93-0.04*r[i,1])])*(0.35+0.75*h)[...,None]; m=(e<0.30)[...,None]; return np.where(m,np.array([0.16,0.14,0.10]),c),h
def setts():
    d,u,v,(a,b,c)=courses(8,9,73,joint=(5,5),wild=0.10); h=np.clip(d,0,1)**0.6; k=0.42+0.22*a; col=np.dstack([k*(1+0.06*b),k,k*(0.98+0.06*c)])*(0.4+0.6*h)[...,None]; return np.where((d<0.25)[...,None],np.array([0.22,0.19,0.14]),col),h
def plain():
    d,u,v,(a,b,c)=courses(9,11,75,joint=(1.6,1.2),wild=0.05); low=np.clip((v-0.80+0.10*(1-(2*u-1)**2)-0.10)/0.07,0,1); k=(0.62+0.26*a-0.22*(c>0.9))*(0.78+0.26*v)*(0.35+0.65*d)*(1-0.6*low); return np.dstack([k*1.02,k*(0.50+0.12*b),k*(0.36+0.10*b)]),v
def rust():
    y,x=np.mgrid[0:S,0:S].astype(np.float32); w=0.5+0.5*np.cos(x/S*2*np.pi*12); k=0.38+0.36*w; r=np.clip((noise(6,77)*0.6+0.4*noise(20,78)-0.50)*5,0,1)[...,None]; seam=(np.abs(y%256-128)<3)[...,None]; c=np.dstack([k*0.98,k,k*1.01])*(1-r)+np.array([0.46,0.24,0.11])*(0.5+0.7*w)[...,None]*r; return c*np.where(seam,0.45,1),w
def hull():
    r=np.random.default_rng(79); k=np.full((S,S),0.66,np.float32); edge=np.zeros((S,S),np.float32)
    cells=[(0,0,4,3),(4,0,4,2),(4,2,2,2),(6,2,2,3),(0,3,2,3),(2,3,2,2),(4,4,2,2),(2,5,4,3),(6,5,2,3),(0,6,2,2)]; u=S//8
    for x,y,w,h in cells: k[y*u:(y+h)*u,x*u:(x+w)*u]=0.58+0.16*r.random(); edge[y*u:(y+h)*u,x*u:x*u+4]=1; edge[y*u:y*u+4,x*u:(x+w)*u]=1
    for x,y,w,h in cells:
        if r.random()<0.5: X,Y=int((x+w*0.3)*u),int((y+h*0.35)*u); k[Y:Y+30,X:X+52]*=0.82
        if r.random()<0.4: X,Y=int((x+w*0.55)*u),int((y+h*0.6)*u); k[Y:Y+26:6,X:X+44]*=0.4
    k=np.where(edge>0,0.16,k); return np.dstack([k,k*1.01,k*1.02]),1-edge
def panels():
    y,x=np.mgrid[0:S,0:S].astype(np.float32); u,v=x%128,y%256; e=np.minimum(np.minimum(u,128-u),np.minimum(v,256-v)); a=np.random.default_rng(81).random((2,4))[(y//256).astype(int),(x//128).astype(int)]; k=np.where(e<2.2,0.22,0.70+0.07*a); return np.dstack([k,k,k*0.99]),e

here = os.path.dirname(os.path.abspath(__file__))
def shot(name, plan, soft=44, mix=0.55):
    """One period of the photograph, and its heights: half from the layout, half from the light and dark of the photograph."""
    a = np.asarray(Image.open(f'{here}/skins/{name}.webp').convert('RGB'), np.float32) / 255; H = S // 2; t = np.clip(np.arange(S) / soft, 0, 1); t = t * t * (3 - 2 * t)
    def across(b): c = b[:, H:H + S].copy(); w = min(soft, H); c[:, :w] = b[:, H:H + w] * t[None, :w, None] + b[:, H + S:H + S + w] * (1 - t[None, :w, None]); return c
    b = across(a); b = across(b.transpose(1, 0, 2)).transpose(1, 0, 2); h = np.roll(plan()[1], (-H, -H), (0, 1)); h = (h - h.min()) / (np.ptp(h) + 1e-6); g = grey(b); g = (g - g.min()) / (np.ptp(g) + 1e-6); return b, h * mix + g * (1 - mix)
L = [
    ('plaster', layer(load('plaster-white/color.jpg') * 0.45 + load('whitewash-wall/color.jpg') * 0.65, bump=2.4, gain=2.1, even=190)),
    ('timber', layer(load('dock/wood-weathered/color.jpg'), bump=3.2, keep=0.75, gain=1.15)),
    ('blocks', layer(load('stone-block-wall/color.jpg'), bump=4.2, keep=0.7, gain=1.1)),
    ('shingles', layer(load('dock/shingles-cedar/color.jpg'), bump=4.0, keep=0.8, gain=1.1)),
    ('rubble', layer(load('brick-weathered/color.jpg'), bump=4.2, keep=0.9, gain=1.2)),
    ('boards', layer(load('dock/siding-cedar/color.jpg'), bump=3.6, keep=0.7, gain=1.15)),
    ('thatch', layer(*shot('thatch', thatch, mix=0.25), bump=3.6, keep=0.9, even=200)), ('plain tiles', layer(*shot('flat', plain), bump=4.4, keep=0.34, even=200, gain=0.95)), ('cobbles', layer(*shot('cobble', cobble, mix=0.7), bump=5.0, keep=0.5, even=200)),
    ('cloth', layer(load('linen-grey/color.jpg'), bump=1.6, keep=0.2, gain=0.8)), ('soil', layer(np.asarray(Image.open(f'{src}/ground/color.jpg').convert('RGB').crop((0, 0, 512, 512)), np.float32) / 255, bump=4.0, keep=0.8)),
    ('brick', layer(*shot('brick', brick), bump=4.2, keep=0.45, even=90, gain=0.58)), ('slate', layer(*shot('slate', slate, mix=0.45), bump=4.6, keep=0.7, even=200, gain=1.0)), ('barrel tiles', layer(*shot('clay', barrel, mix=0.7), bump=5.4, keep=0.42, even=200)),
    ('concrete', layer(*concrete(), bump=2.4, keep=0.8, even=200)), ('plating', layer(*shot('hull', hull, mix=0.5), bump=2.6, keep=0.22, even=60, gain=0.75)),
    ('setts', layer(*shot('setts', setts), bump=4.6, keep=0.6, even=200)), ('corrugated', layer(*shot('rust', rust, mix=0.8), bump=5.0, keep=0.95, even=200)), ('panels', layer(*shot('panels', panels), bump=2.6, keep=0.6, even=200, gain=1.1)), ('paving', layer(load('paving-stones/color.jpg'), bump=4.0, keep=0.4, gain=1.0)),
]
def save(name, items):
    c = np.concatenate([i[0] for i in items]); n = np.concatenate([i[1] for i in items]); Image.fromarray((c * 255).astype(np.uint8)).save(f'{out}/{name}.webp', quality=86, method=6); Image.fromarray((np.clip(n, 0, 1) * 255).astype(np.uint8)).save(f'{out}/{name}-n.webp', quality=88, method=6); print(name, c.shape, os.path.getsize(f'{out}/{name}.webp') // 1024, 'KB +', os.path.getsize(f'{out}/{name}-n.webp') // 1024, 'KB')
save('build', [v for _, v in L]); print([k for k, _ in L])
if len(sys.argv) > 3: sys.exit()  # only the buildings

atlas = Image.open(f'{src}/ground/color.jpg').convert('RGB')
def land(i=None, f=None, mean=None, bump=3.5):
    c = (np.asarray(atlas.crop((0, i * 512, 512, i * 512 + 512)), np.float32) / 255) if f is None else load(f); c = c / np.maximum(blur(c, 80), 0.04) * c.mean((0, 1)); c = c if mean is None else c / c.mean((0, 1)) * np.array(mean, np.float32); h = grey(c); lo, hi = np.percentile(h, [2, 98]); h = np.clip((h - lo) / (hi - lo + 1e-6), 0, 1); return np.clip(c, 0, 1), np.dstack([slope(h, bump), h])
# 0 grass, 1 lush grass, 2 leafy grass, 3 dry grass, 4 earth, 5 sand, 6 mossy rock, 7 forest floor, 8 dry dusty earth, 9 loose stones
GROUND = [land(f='turf/Grass004/color.jpg', mean=(0.36, 0.43, 0.19)), land(11, mean=(0.41, 0.50, 0.21)), land(20, mean=(0.37, 0.41, 0.19)), land(2, mean=(0.60, 0.50, 0.27)), land(0, mean=(0.50, 0.41, 0.30)), land(5, mean=(0.70, 0.60, 0.45)), land(15, mean=(0.47, 0.46, 0.42)), land(3, mean=(0.42, 0.33, 0.21)), land(16, mean=(0.60, 0.51, 0.40), bump=3.0), land(14, mean=(0.56, 0.50, 0.43), bump=5.0)]
save('ground', GROUND)

# plants.webp: 4 x 2 pictures of 512 px with clear backgrounds: oak, ash, pine, ivy / grass, dry grass, flowers, reeds
def cut(f, box=None):
    im = Image.open(f'{src}/{f}').convert('RGBA'); im = im.crop(box) if box else im; b = im.getchannel('A').point(lambda v: 255 if v > 90 else 0).getbbox(); return im.crop(b)
def fit(im, s=500):
    k = s / max(im.size); return im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
def cell(): return Image.new('RGBA', (S, S), (0, 0, 0, 0))
def spray(f):
    c = cell(); im = fit(cut(f)); c.paste(im, ((S - im.width) // 2, S - im.height), im); return c
def weed(i):
    """One plant of the sheet, without crumbs of its neighbours: only the largest connected piece stays."""
    im = cut('grass/weeds.webp', (i % 8 * 256, i // 8 * 256, i % 8 * 256 + 256, i // 8 * 256 + 256)); a = np.asarray(im).copy(); m = a[..., 3] > 60; lab = np.zeros(m.shape, int); k = 0; best = (0, 0)
    for y, x in zip(*np.nonzero(m)):
        if lab[y, x]: continue
        k += 1; todo = [(y, x)]; lab[y, x] = k; n = 0
        while todo:
            j, i2 = todo.pop(); n += 1
            for v, u in ((j + 1, i2), (j - 1, i2), (j, i2 + 1), (j, i2 - 1)):
                if 0 <= v < m.shape[0] and 0 <= u < m.shape[1] and m[v, u] and not lab[v, u]: lab[v, u] = k; todo.append((v, u))
        best = max(best, (n, k))
    a[lab != best[1], 3] = 0; im = Image.fromarray(a); return im.crop(im.getchannel('A').getbbox())
def scatter(leaf, count, size, seed, box=(20, 20, 492, 492), dark=True):
    r = np.random.default_rng(seed); c = cell()
    for i in range(count):
        s = r.uniform(*size); im = fit(leaf, int(s)).rotate(r.uniform(0, 360), expand=True, resample=Image.BICUBIC); k = (0.5 + 0.6 * i / count if dark else 1) * r.uniform(0.85, 1.1); q = np.asarray(im).copy(); q[..., :3] = np.clip(q[..., :3] * k, 0, 255); im = Image.fromarray(q); a = r.uniform(0, 6.283); d = np.sqrt(r.random()); x = (box[0] + box[2]) / 2 + np.cos(a) * d * (box[2] - box[0]) * 0.42; y = (box[1] + box[3]) / 2 + np.sin(a) * d * (box[3] - box[1]) * 0.42; c.alpha_composite(im, (int(np.clip(x - im.width / 2, 0, S - im.width)), int(np.clip(y - im.height / 2, 0, S - im.height))))
    return c
from PIL import ImageDraw
def tuft(n, root, tip, high, seed, wide=6, heads=None):
    r = np.random.default_rng(seed); K = 2; c = Image.new('RGBA', (S * K, S * K), (0, 0, 0, 0)); d = ImageDraw.Draw(c)
    for i in range(n):
        x0 = S * K * (0.5 + r.normal(0, 0.10)); lean = r.normal(0, 0.30); h = S * K * r.uniform(*high); w = K * r.uniform(0.6, 1) * wide; k = r.uniform(0.6, 1.12); pts = []; N = 12
        for j in range(N + 1): u = j / N; pts.append((x0 + (lean * u + lean * 0.9 * u * u) * h * 0.6, S * K - 2 - h * u * (1 - 0.18 * abs(lean) * u)))
        for j in range(N):
            u = j / N; col = tuple(int(np.clip((root[q] * (1 - u) + tip[q] * u) * k, 0, 255)) for q in range(3)) + (255,); d.line([pts[j], pts[j + 1]], fill=col, width=max(1, int(w * (1 - u * 0.85))))
        if heads and r.random() < heads[1]:
            im = fit(heads[0][i % len(heads[0])], int(r.uniform(34, 56) * K)); p = pts[-1]; c.alpha_composite(im, (int(np.clip(p[0] - im.width / 2, 0, c.width - im.width)), int(np.clip(p[1] - im.height / 2, 0, c.height - im.height))))
    return c.resize((S, S), Image.LANCZOS)
def clump(f, n, size, seed, gain=1.0):
    """A thick round head of leaves, dark inside and bright at the rim, from many turned sprays."""
    r = np.random.default_rng(seed); leaf = cut(f); leaf = leaf.crop((0, 0, leaf.width, int(leaf.height * 0.86))); c = cell()
    for i in range(n):
        u = i / (n - 1); s = r.uniform(*size) * (1.1 - 0.25 * u); im = fit(leaf, int(s)).rotate(r.uniform(0, 360), expand=True, resample=Image.BICUBIC); k = (0.40 + 0.72 * u) * r.uniform(0.88, 1.12) * gain; q = np.asarray(im).copy().astype(np.float32); q[..., :3] = np.clip(q[..., :3] * k * np.array([0.94 + 0.12 * u, 1, 0.9]), 0, 255); im = Image.fromarray(q.astype(np.uint8)); a = r.uniform(0, 6.283); d = np.sqrt(r.random()) * (0.62 if u < 0.5 else 0.72); x = 256 + np.cos(a) * d * 205; y = 256 + np.sin(a) * d * 205; c.alpha_composite(im, (int(np.clip(x - im.width / 2, 2, S - im.width - 2)), int(np.clip(y - im.height / 2, 2, S - im.height - 2))))
    return c
def wheat(seed):
    r = np.random.default_rng(seed); K = 2; c = Image.new('RGBA', (S * K, S * K), (0, 0, 0, 0)); d = ImageDraw.Draw(c)
    for i in range(34):
        x0 = S * K * (0.08 + 0.84 * (i * 0.618 % 1)); lean = r.normal(0, 0.09); h = S * K * r.uniform(0.62, 0.86); k = r.uniform(0.68, 1.12); x1 = x0 + lean * h; y1 = S * K - h; col = lambda c: tuple(int(min(255, v * k)) for v in c) + (255,)
        d.line([(x0, S * K), ((x0 + x1) / 2 - lean * 30, S * K - h / 2), (x1, y1)], fill=col((186, 150, 78)), width=9)
        if i % 3 == 0: d.line([(x0, S * K - h * 0.3), (x0 + 70 * (1 if i % 2 else -1), S * K - h * 0.62)], fill=col((150, 132, 62)), width=8)
        for j in range(9):
            t = j / 8; cx = x1 + lean * 150 * t; cy = y1 - 150 * t + 14; w = 15 * (1 - 0.55 * t)
            for e in (-1, 1): d.ellipse([cx + e * 9 - w / 2 - 4, cy - 15, cx + e * 9 + w / 2 + 4, cy + 13], fill=col((232, 192, 104) if (j + (e > 0)) % 2 else (206, 160, 78)))
            d.line([(cx, cy), (cx + (j % 2 * 2 - 1) * 26, cy - 46)], fill=col((236, 208, 134)), width=3)
    return c.resize((S, S), Image.LANCZOS)
def fern():
    c = Image.new('RGBA', (S * 2, S * 2), (0, 0, 0, 0)); d = ImageDraw.Draw(c); r = np.random.default_rng(4)
    for f in range(7):
        a = -1.05 + f * 0.35; L = S * 2 * (0.93 - 0.18 * abs(f - 3) / 3)
        for i in range(34):
            u = i / 33; b = a * (1 + 0.55 * u); x = S + np.sin(b) * L * u; y = S * 2 - np.cos(b) * L * u; w = 88 * np.sin(np.pi * min(1, u * 0.92 + 0.10)) ** 0.8
            for e in (-1, 1): q = b + e * 1.15; k = 0.62 + 0.45 * u + r.uniform(-0.06, 0.06); d.line([(x, y), (x + np.sin(q) * w, y - np.cos(q) * w)], fill=(int(86 * k), int(136 * k), int(50 * k), 255), width=11)
    return c.resize((S, S), Image.LANCZOS)
petals = Image.new('RGBA', (120, 120), (0, 0, 0, 0)); _d = ImageDraw.Draw(petals); [_d.ellipse([60 + 30 * np.cos(a) - 26, 60 + 30 * np.sin(a) - 26, 60 + 30 * np.cos(a) + 26, 60 + 30 * np.sin(a) + 26], fill=(204 + i * 6, 54 + i * 9, 128 + i * 8, 255)) for i, a in enumerate(np.arange(5) * 1.2566)]; _d.ellipse([50, 50, 70, 70], fill=(250, 226, 130, 255))
def vine():
    c = scatter(weed(13), 60, (50, 84), 8); f = scatter(petals, 46, (30, 48), 9, dark=False); c.alpha_composite(f); return c
small = [fit(h, 90) for h in (weed(2), weed(9), weed(10), weed(9))]
# 4 x 3 pictures: oak, ash, pine, ivy / grass, dry grass, flowers, reeds / wheat, fern, flowering vine, single oak spray
cells = [clump('trees/oak_color.png', 30, (190, 270), 2), clump('trees/ash_color.png', 34, (200, 280), 3, 1.12), spray('trees/pine_color.png'), scatter(weed(13), 95, (56, 100), 3), tuft(74, (58, 72, 28), (128, 150, 66), (0.35, 0.95), 5, 9), tuft(70, (96, 78, 40), (206, 176, 108), (0.4, 0.97), 6, 9), tuft(64, (52, 70, 26), (112, 136, 58), (0.30, 0.86), 7, 8, heads=(small, 0.42)), tuft(44, (60, 80, 38), (140, 152, 80), (0.6, 0.99), 8, 11), wheat(4), fern(), vine(), spray('trees/oak_color.png')]
sheet = Image.new('RGBA', (S * 4, S * 3))
for i, c in enumerate(cells):
    q = np.asarray(c).astype(np.float32); m = q[..., 3] > 150; mean = q[m, :3].mean(0); near = q.copy(); near[~m, :3] = mean; sheet.paste(Image.fromarray(near.astype(np.uint8)), (i % 4 * S, i // 4 * S))
sheet.save(f'{out}/plants.webp', quality=88, method=6, exact=True); print('plants', sheet.size, os.path.getsize(f'{out}/plants.webp') // 1024, 'KB')
