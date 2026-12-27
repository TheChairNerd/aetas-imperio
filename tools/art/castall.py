"""Bakes every person, rider, beast and machine whose master model lies in art/solid, then packs them into the game.
  python tools/art/castall.py <raw folder> [name ...]        (without names: whatever is newer than its bake)
The masters were drawn from the words in cast.py and made solid by tools/art/make/solidq.py. Older ships and engines come from folk-all.sh; give both raw folders to folkpack.py."""
import sys, os, subprocess, re
A = os.path.dirname(os.path.abspath(__file__)).replace('\\', '/'); G = os.path.dirname(os.path.dirname(A)); SOLID = os.environ.get('SOLID', G + '/art/solid'); B = os.environ.get('BLENDER', 'C:/Program Files/Blender Foundation/Blender 5.1/blender.exe'); P = os.environ.get('PYTHON', 'python')
sys.dont_write_bytecode = True; sys.path.insert(0, A); import host
RAW = sys.argv[1]; os.makedirs(RAW, exist_ok=True); solids = {f.rsplit('.', 1)[0] for f in os.listdir(SOLID) if f.endswith(('.glb', '.blend'))}; made = lambda q: max(when(f'{SOLID}/{q}.glb'), when(f'{SOLID}/{q}.blend')); when = lambda p: os.path.getmtime(p) if os.path.exists(p) else 0
def needs(f, deep=0):
    """The master models a recipe names."""
    out = set()
    if deep < 6:
        for c in getattr(f, '__closure__', None) or ():
            try: v = c.cell_contents
            except ValueError: continue
            todo = [v]
            while todo:
                x = todo.pop()
                if isinstance(x, str): out |= {x} & solids
                elif isinstance(x, (tuple, list)): todo += x
                elif callable(x): out |= needs(x, deep + 1)
    return out
def due(n): s = needs(host.R[n]) or ({'villager'} if n.startswith('gear.') else set()); return s and max(made(q) for q in s) > when(f'{RAW}/{n}.npz')
names = sys.argv[2:] or [n for n in host.R if due(n)]; env = dict(os.environ, PYTHONDONTWRITEBYTECODE='1')
for size, L in ((512, [n for n in names if not host.about(n)[2]]), (1024, [n for n in names if host.about(n)[2]])):
    for i in range(0, len(L), 6):
        r = subprocess.run([B, '-b', '--factory-startup', '-P', A + '/castbake.py', '--', 'bake', RAW, str(size), SOLID, *L[i:i + 6]], stdin=subprocess.DEVNULL, capture_output=True, text=True, errors='replace', env=env); print('\n'.join(l for l in r.stdout.splitlines() if re.match(r'DONE|.*Error', l)), flush=True)
print('Now: ' + P + ' tools/art/folkpack.py public <raw folder of folk-all.sh> ' + RAW)
