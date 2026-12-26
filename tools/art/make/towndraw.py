import sys, os, time; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[HERE,os.path.dirname(HERE)]
import comfy, town, threading
from concurrent.futures import ThreadPoolExecutor
FORCE='-f' in sys.argv; seed=int(next((a[2:] for a in sys.argv if a.startswith('-s')),1)); a=[x for x in sys.argv[1:] if not x.startswith('-')]
names=[n for n in (a or list(town.ALL)) if FORCE or not os.path.exists(f'{HERE}/townpics/{n}.png')]
def one(n):
    try:
        t=time.time(); o=comfy.edit([], town.ALL[n], 'b_'+n, seed=seed, size=(1024,1024)); f=o['12']['images'][0]['filename']; os.replace(f'{HERE}/comfy/out/{f}', f'{HERE}/townpics/{n}.png'); print(n, round(time.time()-t), flush=True)
    except Exception as e: print('FAILED', n, repr(e)[:200], flush=True)
# all of them wait in the line together, so that the picture model is loaded only once
with ThreadPoolExecutor(len(names) or 1) as ex: list(ex.map(one, names))
print('DRAWN', len(names))
