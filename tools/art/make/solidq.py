# One line for everything that has to become solid: people from pics/ and buildings (t:<name>) from townpics/. The order is read anew every time from order.txt, so it can be changed on the way.
import sys, os, shutil, time, importlib
S=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[S]
import solid as so
bad=set()
def job(w): t=w.startswith('t:'); n=w[2:] if t else w; return n, f'{S}/{"towncut" if t else "pics"}/{n}.png', f'{S}/{"townsolid" if t else "solid"}/{n}.glb'
def stray(n): return [f for f in os.listdir(S+'/comfy/out') if f.startswith('t_'+n+'_') and f.endswith('.glb')]
while True:
    if os.path.exists(S+'/solidq.stop'): break
    todo=[w for w in open(S+'/order.txt').read().split() if w not in bad and not os.path.exists(job(w)[2]) and os.path.exists(job(w)[1])]
    if not todo: time.sleep(15); continue
    w=todo[0]; n,pic,out=job(w); importlib.reload(so)
    try:
        f=stray(n)
        if f and os.path.getmtime(f'{S}/comfy/out/{f[0]}')>os.path.getmtime(pic): shutil.move(f'{S}/comfy/out/{f[0]}', out); print(w,'was ready',flush=True); continue
        for x in f: os.remove(f'{S}/comfy/out/{x}')
        shutil.copy(pic, f'{S}/comfy/in/{n}.png'); o,t=so.solid(n+'.png','t_'+n,cut=w.startswith('t:')); shutil.move(f'{S}/comfy/out/{stray(n)[0]}', out); print(w,t,'s',os.path.getsize(out)//1024,'KB',flush=True)
    except Exception as e: bad.add(w); print('FAILED',w,repr(e)[:300],flush=True)
