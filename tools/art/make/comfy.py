import json, sys, time, urllib.request, os
U='http://127.0.0.1:8199'
def call(p, d=None):
    r=urllib.request.Request(U+p, json.dumps(d).encode() if d is not None else None, {'Content-Type':'application/json'}); return json.load(urllib.request.urlopen(r, timeout=600))
def run(g, wait=600):
    try: i=call('/prompt', {'prompt':g})['prompt_id']
    except urllib.error.HTTPError as e: print('REFUSED', e.read().decode()[:1500]); return None
    t=time.time()
    while time.time()-t<wait:
        try: h=call('/history/'+i).get(i)
        except OSError: time.sleep(2); continue      # the server is deep in work and does not answer
        if h:
            s=h['status']
            if s['status_str']!='success': print('FAILED', [m for m in s['messages'] if m[0]=='execution_error'][:1].__str__()[:1800])
            return h['outputs']
        time.sleep(0.5)
def edit(img, text, name, seed=1, steps=8, size=(1024,1024), model='2511'):
    lora='Qwen-Image-Edit-2509-Lightning-8steps-V1.0-bf16.safetensors' if steps==8 else 'Qwen-Image-Edit-2509-Lightning-4steps-V1.0-bf16.safetensors'
    imgs=[img] if isinstance(img,str) else (img or [])
    g={'1':dict(class_type='UNETLoader',inputs=dict(unet_name='qwen_image_edit_2509_fp8_e4m3fn.safetensors',weight_dtype='default')),
       '2':dict(class_type='CLIPLoader',inputs=dict(clip_name='qwen_2.5_vl_7b_fp8_scaled.safetensors',type='qwen_image')),
       '3':dict(class_type='VAELoader',inputs=dict(vae_name='qwen_image_vae.safetensors')),
       '4':dict(class_type='LoraLoaderModelOnly',inputs=dict(model=['1',0],lora_name=lora,strength_model=1.0)),
       '5':dict(class_type='ModelSamplingAuraFlow',inputs=dict(model=['4',0],shift=3.0)),
       '7':dict(class_type='TextEncodeQwenImageEditPlus',inputs=dict(clip=['2',0],vae=['3',0],prompt=text)),
       '8':dict(class_type='ConditioningZeroOut',inputs=dict(conditioning=['7',0])),
       '9':dict(class_type='EmptySD3LatentImage',inputs=dict(width=size[0],height=size[1],batch_size=1)),
       '10':dict(class_type='KSampler',inputs=dict(model=['5',0],positive=['7',0],negative=['8',0],latent_image=['9',0],seed=seed,steps=steps,cfg=1.0,sampler_name='euler',scheduler='simple',denoise=1.0)),
       '11':dict(class_type='VAEDecode',inputs=dict(samples=['10',0],vae=['3',0])),
       '12':dict(class_type='SaveImage',inputs=dict(images=['11',0],filename_prefix=name))}
    for k,im in enumerate(imgs): g[f'2{k}']=dict(class_type='LoadImage',inputs=dict(image=im)); g['7']['inputs'][f'image{k+1}']=[f'2{k}',0]
    return run(g)
