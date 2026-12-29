"""Aduce în dosarul curent stânca și cerul de pe Poly Haven (CC0): python descarca.py"""
import json,os,urllib.request
def get(u): return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=120).read()
def salveaza(u,p):
    if os.path.exists(p): return
    os.makedirs(os.path.dirname(p),exist_ok=True); d=get(u); open(p+'.t','wb').write(d); os.replace(p+'.t',p); print(p)
fisiere=lambda a: json.loads(get('https://api.polyhaven.com/files/'+a))
a='coast_rocks_05'; b=fisiere(a)['blend']; b=b['8k']['blend']; salveaza(b['url'],f'ph/{a}/{a}.blend')
for k,v in b['include'].items(): salveaza(v['url'],f'ph/{a}/{k}')
a='lago_disola'; salveaza(fisiere(a)['hdri']['4k']['hdr']['url'],f'ph/hdri/{a}.hdr')
# interiorul în care stau dozatoarele (cer de cameră cu ferestre, parchet, perete, blat, plantă) și granulele de pe stâncă
a='lebombo'; salveaza(fisiere(a)['hdri']['4k']['hdr']['url'],f'ph/hdri/{a}.hdr')
for a in ('laminate_floor_02','painted_plaster_wall','oak_veneer_01','rock_face_03'):
    f=fisiere(a)
    for k,n in (('Diffuse','culoare'),('Rough','asprime'),('nor_gl','normala'),('Displacement','relief')): salveaza(f[k]['4k']['jpg']['url'],f'ph/tex/{a}-{n}.jpg')
a='potted_plant_04'; b=fisiere(a)['blend']; b=b['4k' if '4k' in b else '2k']['blend']; salveaza(b['url'],f'ph/{a}/{a}.blend')
for k,v in b['include'].items(): salveaza(v['url'],f'ph/{a}/{k}')
