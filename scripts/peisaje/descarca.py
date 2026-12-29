import json,os,sys,urllib.request,concurrent.futures as cf
H={'User-Agent':'Mozilla/5.0'}
def get(u): return urllib.request.urlopen(urllib.request.Request(u,headers=H),timeout=120).read()
def salveaza(u,p):
    if os.path.exists(p): return
    os.makedirs(os.path.dirname(p),exist_ok=True); d=get(u); open(p+'.t','wb').write(d); os.replace(p+'.t',p)
M={'fir_tree_01':'2k','fir_sapling_medium':'2k','fir_sapling':'2k','pine_sapling_small':'1k','fern_02':'2k','grass_medium_01':'2k','grass_medium_02':'2k','moss_01':'2k','rock_moss_set_01':'4k','rock_moss_set_02':'4k','boulder_01':'4k','mountainside':'4k','rock_face_01':'4k','rock_face_02':'4k','stone_01':'2k','rock_07':'4k','rock_09':'4k','shrub_02':'2k','shrub_03':'2k','shrub_04':'2k','celandine_01':'1k','dandelion_01':'1k','dead_tree_trunk':'2k','dead_tree_trunk_02':'2k','periwinkle_plant':'2k','namaqualand_boulder_02':'2k','bark_debris_01':'1k','island_tree_02':'2k','namaqualand_boulder_04':'4k','namaqualand_boulder_05':'8k','namaqualand_boulder_06':'4k','shrub_sorrel_01':'4k','nettle_plant':'4k','lemon':'2k','food_lime_01':'2k'}
T=['river_small_rocks','ganges_river_pebbles','rocks_ground_05','forrest_ground_01','leafy_grass','aerial_grass_rock','aerial_rocks_02','rock_face_03','mossy_rock','sparse_grass','cliff_side','snow_02']
W=['kloofendal_48d_partly_cloudy_puresky','qwantani_morning_puresky','kloofendal_43d_clear_puresky','stream']
def model(a,r):
    f=json.loads(get('https://api.polyhaven.com/files/'+a)); b=f['blend']; r=r if r in b else sorted(b)[0]; b=b[r]['blend']; L=[(b['url'],f'ph/{a}/{a}.blend')]+[(v['url'],f'ph/{a}/{k}') for k,v in b['include'].items()]; return L
def tex(a):
    f=json.loads(get('https://api.polyhaven.com/files/'+a)); L=[]
    for h in('Diffuse','nor_gl','Rough','Displacement'):
        if h in f: L.append((f[h]['4k']['jpg']['url'],f'ph/tex/{a}_{h}.jpg'))
    return L
def hd(a): return [(json.loads(get('https://api.polyhaven.com/files/'+a))['hdri']['4k']['hdr']['url'],f'ph/hdri/{a}.hdr')]
with cf.ThreadPoolExecutor(10) as ex:
    fs=[ex.submit(model,a,r) for a,r in M.items()]+[ex.submit(tex,a) for a in T]+[ex.submit(hd,a) for a in W]
    L=[]
    for f in fs:
        try:L+=f.result()
        except Exception as e: print('ERR',e)
    print(len(L))
    for (u,p),f in [((u,p),ex.submit(salveaza,u,p)) for u,p in L]:
        try:f.result()
        except Exception as e: print('ERR',p,e)
