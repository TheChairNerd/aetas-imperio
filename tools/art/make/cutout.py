# Cuts the drawn buildings out of their plain ground, plate and all: what an edge parts from the border, what the background remover keeps, and the whole plate between its three visible corners.
import sys, os, glob, numpy as np; from PIL import Image, ImageDraw; from scipy import ndimage as nd
S=os.path.dirname(os.path.abspath(__file__)); os.makedirs(S+'/towncut',exist_ok=True); from rembg import remove
HAND={'glass-hall':((.015,.60),(.476,.865),(.97,.535))}      # where the plate can not be found by itself
def biggest(m,least=0.02):
    L,k=nd.label(m)
    if not k: return m
    s=nd.sum(m,L,range(1,k+1)); return np.isin(L,[i+1 for i in range(k) if s[i]>m.size*least or s[i]==s.max()])
def cut(n,t=0.020):
    im=Image.open(f'{S}/townpics/{n}.png').convert('RGB'); a=np.asarray(im,np.float32)/255; b=nd.gaussian_filter(a,(1.0,1.0,0)); g=np.sqrt(sum(nd.sobel(b[...,c],i)**2 for c in range(3) for i in (0,1)))/8
    H,W=g.shape; hi,lo=a.max(-1),a.min(-1); free=(g<t)&(hi>0.35)&(hi-lo<0.40)&~((a[...,2]-a[...,0])>0.42); free[:3]=free[-3:]=True; free[:,:3]=free[:,-3:]=True
    L,k=nd.label(free); u=np.unique(np.concatenate([L[0],L[-1],L[:,0],L[:,-1]])); back=nd.binary_dilation(np.isin(L,u[u>0]),iterations=2); m=~back; thick=biggest(nd.binary_opening(m,iterations=5)); m=nd.binary_reconstruction(thick,m) if hasattr(nd,'binary_reconstruction') else nd.binary_propagation(thick,mask=nd.binary_opening(m,iterations=4)|thick)
    r=np.asarray(remove(im))[...,3]>110; r=biggest(r,0.004)
    # the plate: its left, right and lower corner stand out even where its top is as pale as the ground
    q=thick|biggest(nd.binary_opening(r,iterations=4)); y,x=np.nonzero(q); low=y>y.min()+(y.max()-y.min())*0.35; bx=x[y>=y.max()-2].mean(); by=y.max(); Lx,Rx=x[low].min(),x[low].max(); Ly=y[(x<=Lx+3)&low].mean(); Ry=y[(x>=Rx-3)&low].mean(); plate=Image.new('L',(W,H),0); ok=by>Ly+W*0.08 and by>Ry+W*0.08 and abs((Ry-Ly))<W*0.12
    if n in HAND: ok=True; (Lx,Ly),(bx,by),(Rx,Ry)=[(p[0]*W,p[1]*H) for p in HAND[n]]
    if ok: ImageDraw.Draw(plate).polygon([(Lx+3,Ly),(bx,by-3),(Rx-3,Ry),(Lx+Rx-bx,Ly+Ry-by+6)],fill=255)
    m=nd.binary_fill_holes(m|r|(np.asarray(plate)>0)); hole=nd.binary_opening(back&~r,iterations=9); hole=biggest(hole&m&~(np.asarray(plate)>0),0.004) if 'beacon' in n and n.startswith('space') else np.zeros_like(m)
    al=nd.gaussian_filter((m&~hole).astype(np.float32),0.8); return (np.dstack([a,al])*255).round().astype(np.uint8), ok
if __name__=='__main__':
    for n in (sys.argv[1:] or sorted(os.path.basename(f)[:-4] for f in glob.glob(S+'/townpics/*.png'))):
        o,ok=cut(n); Image.fromarray(o).save(f'{S}/towncut/{n}.png')
        if not ok: print('no plate found:',n,flush=True)
