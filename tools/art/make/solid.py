import sys, time, shutil, json, copy, os
from comfy import *
HERE=os.path.dirname(os.path.abspath(__file__))
def solid(img, name, seed=12345, faces=120000, tex=2048, keep=True, wait=900, cut=False):
    """picture in comfy/in -> comfy/out/<name>_00001_.glb"""
    g=json.load(open(HERE+'/trellis.json')); g['39']['inputs'].update(backend='sdpa', keep_models_loaded=keep, sparse_backend='xformers', low_vram=True); [g[k]['inputs'].update(shape_sampler='euler', shape_steps=14) for k in ('215','216')]
    g['261']['inputs'].update(sampler='euler', texture_steps=12); g['214']['inputs'].update(sparse_structure_sampler='euler', dino_substeps=4); g['216']['inputs'].update(shape_steps=8, max_num_tokens=32000)
    g['6']['inputs']['image']=img; g['194']['inputs']['remove_background']=not cut; g['209']['inputs']['value']=faces; g['260']['inputs']['value']=tex; g['214']['inputs']['seed']=seed; g['261']['inputs']['seed']=seed
    if cut: g['161']['inputs'].update(resolution=512, remove_inner_faces=False); fine=any(k in name for k in ('hall','keep','beacon','market','college','abbey','airfield','plant')); g['261']['inputs'].update(texture_guidance_strength=5.0 if fine else 3.5, texture_steps=11 if fine else 8); g['216']['inputs'].update(shape_steps=11 if fine else 8, max_num_tokens=26000 if fine else 15000)      # a hut needs half the detail of a town hall; houses: townbake.py takes only what can be seen anyway
    if cut and not fine: g['261']['inputs']['resolution']=512      # their sheet is 1024 wide: half the fineness is enough
    # eleven million triangles cost the rebuild a minute on one core: thinned first, on the card
    g['300']={'class_type':'Trellis2SimplifyMesh','inputs':{'mesh':['193',0],'target_face_num':1200000,'method':'Cumesh'}}; g['161']['inputs']['mesh']=['300',0]
    # no plain export on the way: the texture step takes the mesh directly
    g['261']['inputs']['trimesh']=['264',0]; [g.pop(k) for k in ('203','265','267','266','219')]; g['262']['inputs']['filename_prefix']=name
    t=time.time(); o=run(g, wait); return o, round(time.time()-t)
if __name__=='__main__':
    for n in sys.argv[1:]: shutil.copy(f'{HERE}/comfy/out/{n}_00001_.png', f'{HERE}/comfy/in/{n}.png'); print(n, solid(n+'.png', n))
