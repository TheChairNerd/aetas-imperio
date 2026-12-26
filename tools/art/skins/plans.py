"""Draws the layout of every surface as a picture that repeats, two by two, for the generator to turn into a photograph."""
import sys, os
here=os.path.dirname(os.path.abspath(__file__)); sys.argv=['x','textures',here+'/plans']
exec(open(here+'/base.py',encoding='utf8').read())
def voronoi(n, seed, jitter=0.8, squash=1.0, m=None):
    r=np.random.default_rng(seed); m=m or n; y,x=np.mgrid[0:S,0:S].astype(np.float32); P=np.array([((i+0.5*(j%2)+0.5+r.uniform(-.5,.5)*jitter)/n%1*S,(j+0.5+r.uniform(-.5,.5)*jitter)/m*S) for j in range(m) for i in range(n)],np.float32)
    d=np.stack([np.hypot(np.minimum(abs(x-px),S-abs(x-px))*n/m*squash,np.minimum(abs(y-py),S-abs(y-py))) for px,py in P]); o=np.argsort(d,0)[:2]; d1=np.take_along_axis(d,o[:1],0)[0]; d2=np.take_along_axis(d,o[1:2],0)[0]; return d1,d2,o[0]
def barrel():
    n,m=8,7; y,x=np.mgrid[0:S,0:S].astype(np.float32); u=x/S*n; v=y/S*m; i,j=np.floor(u).astype(int)%n,np.floor(v).astype(int); fu,fv=u-np.floor(u),v-j; a,b,c=np.random.default_rng(41).random((3,m,n))[:,j,i]; top=np.sqrt(np.maximum(0,1-((fu-0.5)/0.41)**2)); lip=np.clip((fv-0.90)/0.03,0,1)*np.clip((0.96-fv)/0.03,0,1); k=(0.60+0.22*a)*np.where(top>0.02,0.45+0.6*top,0.22)*(1-0.6*lip); return np.dstack([k*1.05,k*(0.62+0.1*b),k*(0.45+0.12*b)]),top
def cobble():
    d1,d2,i=voronoi(10,71,0.45); r=np.random.default_rng(72).random((200,3)); e=np.clip((d2-d1)/16,0,1); h=np.sqrt(np.clip((e-0.22)/0.78,0,1)); k=0.40+0.10*r[i,0]; c=np.dstack([k*(1.04+0.04*r[i,1]),k,k*(0.93-0.04*r[i,1])])*(0.35+0.75*h)[...,None]; m=(e<0.30)[...,None]; return np.where(m,np.array([0.16,0.14,0.10]),c),h
def setts():
    d,u,v,(a,b,c)=courses(8,9,73,joint=(5,5),wild=0.10); h=np.clip(d,0,1)**0.6; k=0.42+0.22*a; col=np.dstack([k*(1+0.06*b),k,k*(0.98+0.06*c)])*(0.4+0.6*h)[...,None]; return np.where((d<0.25)[...,None],np.array([0.22,0.19,0.14]),col),h
def flat():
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
os.makedirs(out,exist_ok=True); dst=here+'/../comfy/in/'
ALL=dict(slate=slate,flat=flat,clay=barrel,thatch=thatch,brick=brick,cobble=cobble,setts=setts,rust=rust,hull=hull,panels=panels)
for n,f in ALL.items():
    c,_=f(); im=Image.fromarray((np.clip(np.tile(c,(2,2,1)),0,1)*255).astype(np.uint8)); im.save(dst+f'p_{n}.png'); print(n,im.size)
