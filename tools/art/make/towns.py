# Bakes every building whose solid has arrived, finishes it into the game and writes it into the list of ages.
import os,glob,json,subprocess,time,sys
S=os.path.dirname(os.path.abspath(__file__)).replace('\\','/'); G=os.path.dirname(os.path.dirname(os.path.dirname(S))); B='C:/Program Files/Blender Foundation/Blender 5.1/blender.exe'; P='python'; AGES=('dark','steam','iron','glass','space')
def once():
    todo=[]
    for f in sorted(glob.glob(S+'/townsolid/*.glb'),key=os.path.getmtime):
        n=os.path.basename(f)[:-4]
        if n.startswith('ore-'): continue
        o=f'{S}/townraw/{n}.npz'
        if time.time()-os.path.getmtime(f)>8 and (not os.path.exists(o) or os.path.getmtime(o)<os.path.getmtime(f)): todo.append(n)
    if not todo: return
    env=dict(os.environ,PYTHONDONTWRITEBYTECODE='1')
    for n in todo[:4]:
        r=subprocess.run([B,'-b','--factory-startup','-P',G+'/tools/art/townbake.py','--',S+'/townraw',S+'/townsolid',S+'/townpics',n],stdin=subprocess.DEVNULL,capture_output=True,text=True,errors='replace',env=env); l=[x for x in r.stdout.splitlines() if x.startswith('DONE') or 'Error' in x]; print(time.strftime('%H:%M'),*(l or ['NOTHING for '+n,r.stderr[-300:]]),flush=True)
        if not any(x.startswith('DONE') for x in l): open(S+'/townraw/'+n+'.npz','wb').close(); continue
        r=subprocess.run([P,'-B',G+'/tools/art/finish.py',S+'/townraw',G+'/public/models',n],stdin=subprocess.DEVNULL,capture_output=True,text=True,errors='replace',env=env)
        if r.returncode: print('  finish failed',r.stderr[-300:],flush=True); continue
        a,k=n.split('-'); p=G+'/public/models/ages.json'; d=json.load(open(p))
        if k not in d.setdefault(a,[]): d[a]=sorted(d[a]+[k]); json.dump(d,open(p,'w'))
while True:
    once()
    if 'loop' not in sys.argv or os.path.exists(S+'/towns.stop'): break
    time.sleep(10)
