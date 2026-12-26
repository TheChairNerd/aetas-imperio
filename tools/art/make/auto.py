"""Bakes every figure whose solids are there and newer than its bake. auto.py [-l] list only; auto.py loop runs until all is done."""
import sys, os, time, subprocess, glob
S=os.path.dirname(os.path.abspath(__file__)); A=os.path.dirname(S); sys.path.insert(0,A); sys.dont_write_bytecode=True
import host, cast
names=set()
for k in ('MEN','WOMEN','BEASTS','THINGS'): names|=set(getattr(cast,k))
names|={'z_bay','z_dapple','z_draft','z_black','z_camel','z_elephant','horse','villager'}
def seen(f,out,deep=0):
    if deep>5: return
    for c in (getattr(f,'__closure__',None) or ()):
        try: v=c.cell_contents
        except ValueError: continue
        for x in (v if isinstance(v,(tuple,list)) else [v]):
            if isinstance(x,str) and x in names: out.add(x)
            elif callable(x): seen(x,out,deep+1)
            elif isinstance(x,(tuple,list)):
                for y in x:
                    if isinstance(y,str) and y in names: out.add(y)
need={}
for n,f in host.R.items():
    o=set(); seen(f,o)
    if n.startswith('gear.'): o={'villager'}
    need[n]=o
t=lambda p: os.path.getmtime(p) if os.path.exists(p) else 0
def ready():
    r=[]
    for n,o in need.items():
        s=[t(f'{S}/solid/{q}.glb') for q in o]
        if o and all(s) and max(s)>t(f'{S}/raw/{n}.npz') and time.time()-max(s)>4: r.append(n)
    return r
def bake(L):
    big=[n for n in L if host.about(n)[2]]; small=[n for n in L if n not in big]
    for sz,q in ((512,small),(1024,big)):
        for i in range(0,len(q),6): p=subprocess.run(['sh',f'{S}/bake.sh',f'{S}/raw',str(sz),f'{S}/solid',*q[i:i+6]],capture_output=True,text=True); print(time.strftime('%H:%M'),p.stdout.strip(),flush=True)
if '-l' in sys.argv: print('ready',ready()); print('waiting',{n:[q for q in o if not t(f'{S}/solid/{q}.glb')] for n,o in need.items() if any(not t(f'{S}/solid/{q}.glb') for q in o)})
elif 'loop' in sys.argv:
    tried={}
    while True:
        L=[n for n in ready() if tried.get(n,0)<2]
        if L:
            for n in L: tried[n]=tried.get(n,0)+1
            bake(L)
        elif all(t(f'{S}/raw/{n}.npz') or tried.get(n,0)>1 for n in need): break
        else: time.sleep(20)
else: bake(ready())
