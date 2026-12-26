import sys, time, os; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE); sys.path.insert(0,os.path.dirname(HERE)); from comfy import *; import cast, importlib
def main(names, seed=1):
    for n in names:
        if os.path.exists(f'{HERE}/pics/{n}.png') and not FORCE: continue
        b,t=cast.ALL[n]; t0=time.time(); o=edit([b] if b else [], t, 'd_'+n, seed=seed); f=o['12']['images'][0]['filename']; os.makedirs(HERE+'/pics',exist_ok=True); os.replace(f'{HERE}/comfy/out/{f}', f'{HERE}/pics/{n}.png'); print(n, round(time.time()-t0), flush=True)
FORCE='-f' in sys.argv; seed=int(next((a[2:] for a in sys.argv if a.startswith('-s')),1)); a=[x for x in sys.argv[1:] if not x.startswith('-')]; main(a or list(cast.ALL), seed); print('DRAWN')
