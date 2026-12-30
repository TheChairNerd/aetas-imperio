"""The pictures of a match once more for small devices, in public/tex/s/: at the size at which the level Light shows them (src/view/textures.js), so that a phone
does not fetch four times what it needs. Run it after any picture in public/tex/ has changed; it only makes what is missing or older.

  python tools/art/halves.py [all]
"""
import pathlib, re, sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

TEX = pathlib.Path(__file__).resolve().parents[2] / 'public' / 'tex'; OUT = TEX / 's'; OUT.mkdir(exist_ok=True)
TREES = re.compile(r'^(woods|jungle|desert)\d?(-[lms])?$')


def share(name):
    """How much of its size is left: trees need 160 of 256 dots a cell, ships a quarter, everything else half."""
    return 160 / 256 if TREES.match(name) else 0.25 if name.startswith('fleet') else 0.5


def make(f):
    name = f.stem; to = OUT / f.name
    if re.match(r'^boom-\w+-[md]$', name) or name == 'build-n': return None      # tiny already, and always used whole; or not used on small devices at all
    if to.exists() and to.stat().st_mtime >= f.stat().st_mtime and 'all' not in sys.argv: return None
    im = Image.open(f); k = share(name); size = (round(im.width * k), round(im.height * k)); numbers = name.endswith(('-n', '-l', '-m', '-s')) or name in ('sea', 'smoke', 'ore')
    if name == 'ground-n': im = im.convert('RGB').getchannel('B')      # small devices only ask how high every point of the ground stands
    im.convert('RGBA' if im.mode == 'RGBA' else 'RGB').resize(size, Image.BICUBIC if TREES.match(name) else Image.BOX).save(to, 'WEBP', quality=96 if name.startswith('ground') else 93 if name.endswith('-n') or name in ('ore', 'build') else 90 if numbers else 88, method=6, use_sharp_yuv=True)
    return name, size, f.stat().st_size, to.stat().st_size


if __name__ == '__main__':
    with ThreadPoolExecutor(12) as pool: done = [d for d in pool.map(make, sorted(TEX.glob('*.webp'))) if d]
    for n, s, a, b in done: print(f'{n:16} {s[0]:5}x{s[1]:<5} {a / 1024:6.0f} -> {b / 1024:5.0f} KB')
    print(f'{len(done)} made, {sum(d[2] for d in done) / 1e6:.1f} -> {sum(d[3] for d in done) / 1e6:.1f} MB')
