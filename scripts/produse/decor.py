"""Decorul produselor: o stâncă scanată, cu culorile ei reale, și în spate o fotografie
adevărată (lac de munte). Unitatea: decimetrul; produsele stau la z=0. Modelele și
fotografiile: vezi README.md."""
import bpy,sys,os,math,numpy as np
from mathutils import Vector,Euler
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
baza=None
def porneste(natura):
    global baza
    os.chdir(natura); import baza as b; baza=b; return b
def sursa(cheie):
    """Modelul scanat, cu materialul lui neatins."""
    q=baza.aduce(cheie,lambda o:'LOD' not in o or o.endswith('LOD0')); print(cheie,[(o.name,len(o.data.vertices),[round(x,2) for x in o.dimensions]) for o in q.objects],flush=True); return q.objects
def intindere(me,co):
    """Cât e de strâmbată textura scanată în fiecare punct (0 deloc, 1 cu totul): acolo unde stânca a fost tocită ea ajunge în dungi, ca lemnul."""
    me.calc_loop_triangles(); n=len(me.loop_triangles); vi=np.empty(n*3,np.int32); me.loop_triangles.foreach_get('vertices',vi); li=np.empty(n*3,np.int32); me.loop_triangles.foreach_get('loops',li); uv=np.empty(len(me.loops)*2,np.float32); me.uv_layers.active.data.foreach_get('uv',uv); vi=vi.reshape(-1,3); p=co[vi]; t=uv.reshape(-1,2)[li].reshape(-1,3,2).astype(float)
    E=np.stack([p[:,1]-p[:,0],p[:,2]-p[:,0]],-1); d=np.stack([t[:,1]-t[:,0],t[:,2]-t[:,0]],-1); det=np.linalg.det(d); ok=np.abs(det)>1e-14; J=np.zeros((n,3,2)); J[ok]=E[ok]@np.linalg.inv(d[ok]); G=np.einsum('nki,nkj->nij',J,J); tr=G[:,0,0]+G[:,1,1]; dt=np.linalg.det(G); r=np.sqrt(np.clip(tr*tr/4-dt,0,None)); q=np.sqrt((tr/2+r)/np.maximum(tr/2-r,1e-12)); w=np.where(ok,baza.lin(1.7,3.2,q),1.)
    N=len(co); s=np.zeros(N); k=np.zeros(N)
    for j in range(3): np.add.at(s,vi[:,j],w); np.add.at(k,vi[:,j],1)
    s/=np.maximum(k,1); e=np.empty(len(me.edges)*2,np.int32); me.edges.foreach_get('vertices',e); e=e.reshape(-1,2)
    for _ in range(10): a=s.copy(); k=np.ones(N); np.add.at(a,e[:,0],s[e[:,1]]); np.add.at(a,e[:,1],s[e[:,0]]); np.add.at(k,e[:,0],1); np.add.at(k,e[:,1],1); s=a/k
    return s
def finisaj(ob,asp,val,sat,placa=6.):
    """Rugozitatea, luminozitatea și saturația pietrei, plus un relief fin, ca granulele să se vadă și unde scanarea e netedă."""
    for m in {m for m in ob.data.materials if m}:
        nt=m.node_tree
        for b in [n for n in nt.nodes if n.type=='BSDF_PRINCIPLED']:
            r=b.inputs['Roughness']
            if r.is_linked: f=r.links[0].from_socket; x=nt.nodes.new('ShaderNodeMath'); x.operation='MULTIPLY'; x.inputs[1].default_value=asp; nt.links.new(f,x.inputs[0]); nt.links.new(x.outputs[0],r)
            i=b.inputs['Base Color']
            if i.is_linked: f=i.links[0].from_socket; h=nt.nodes.new('ShaderNodeHueSaturation'); h.inputs['Value'].default_value=val; h.inputs['Saturation'].default_value=sat; nt.links.new(f,h.inputs['Color']); nt.links.new(h.outputs[0],i)
            # unde textura scanată e strâmbată intră o altă piatră fotografiată, proiectată drept din trei părți
            at=nt.nodes.new('ShaderNodeAttribute'); at.attribute_name='strambat'; po=nt.nodes.new('ShaderNodeNewGeometry'); mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1/placa,)*3; nt.links.new(po.outputs['Position'],mp.inputs[0])
            def poza(k,cul):
                t=nt.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(f'{baza.R}/ph/tex/rock_face_03-{k}.jpg',check_existing=True); t.image.colorspace_settings.name='sRGB' if cul else 'Non-Color'; t.projection='BOX'; t.projection_blend=.35; nt.links.new(mp.outputs[0],t.inputs[0]); return t.outputs[0]
            hs=nt.nodes.new('ShaderNodeHueSaturation'); hs.inputs['Hue'].default_value=.505; hs.inputs['Saturation'].default_value=.72*sat; hs.inputs['Value'].default_value=1.75*val; nt.links.new(poza('culoare',True),hs.inputs['Color']); mx=nt.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; nt.links.new(at.outputs['Fac'],mx.inputs[0]); nt.links.new(h.outputs[0],mx.inputs[6]); nt.links.new(hs.outputs[0],mx.inputs[7]); nt.links.new(mx.outputs[2],i)
            un=nt.nodes.new('ShaderNodeMath'); un.operation='SUBTRACT'; un.inputs[0].default_value=1; nt.links.new(at.outputs['Fac'],un.inputs[1])
            for nm in [q for q in nt.nodes if q.type=='NORMAL_MAP']: nt.links.new(un.outputs[0],nm.inputs['Strength'])
            rl=nt.nodes.new('ShaderNodeBump'); rl.inputs['Distance'].default_value=.05*placa; nt.links.new(at.outputs['Fac'],rl.inputs['Strength']); nt.links.new(poza('relief',False),rl.inputs['Height'])
            g=nt.nodes.new('ShaderNodeNewGeometry'); z=nt.nodes.new('ShaderNodeTexNoise'); z.inputs['Scale'].default_value=22; z.inputs['Detail'].default_value=6; z.inputs['Roughness'].default_value=.68; nt.links.new(g.outputs['Position'],z.inputs['Vector']); u=nt.nodes.new('ShaderNodeBump'); u.inputs['Distance'].default_value=.035; u.inputs['Strength'].default_value=.55; nt.links.new(z.outputs[0],u.inputs['Height'])
            nn=b.inputs['Normal']
            if nn.is_linked: nt.links.new(nn.links[0].from_socket,rl.inputs['Normal'])
            nt.links.new(rl.outputs[0],u.inputs['Normal'])
            nt.links.new(u.outputs[0],nn)
def piatra(cheie,raza=0,i=0,marime=1.,rot=0.,inclin=(0,0),x=0,y=0,z=0,plat=.03,sam=1,asp=1.,val=1.,sat=1.):
    """O stâncă; cu `raza`, locul de sub produse e tocit la z=0 cât să stea drept."""
    src=sursa(cheie)[i]; me=src.data.copy(); n=len(me.vertices); v=np.empty(n*3); me.vertices.foreach_get('co',v); v=v.reshape(-1,3); v-=(v.max(0)+v.min(0))/2
    M=np.array(Euler((*inclin,rot)).to_matrix()); v=v@M.T*10*marime
    if raza:
        q=np.hypot(v[:,0]+x,(v[:,1]+y)*np.where(v[:,1]+y<0,.8,1))/raza; V_=v[q<1]; g=np.round(V_[:,:2]/.22).astype(int); u,inv=np.unique(g,axis=0,return_inverse=True); mx=np.full(len(u),-9e9); np.maximum.at(mx,inv.ravel(),V_[:,2]); zt=np.percentile(mx,35)
        ns=plat*(baza.fbm(v[:,0]*1.1,v[:,1]*1.1,4,sam)+.5*baza.fbm(v[:,0]*6,v[:,1]*6,4,sam+3)); zr=v[:,2]-zt; w=baza.lin(1.25,.75,q)*baza.lin(-1.6,-.5,zr); fata=baza.lin(.5,.78,-(v[:,1]+y)/raza)*w; w=w*(1-.8*fata); zr=np.where(zr>0,zr*(1-.72*fata),zr)  # în fața produselor stânca rămâne colțuroasă, doar mai joasă
        v[:,2]=zr*(1-w)+(ns-.02+.16*np.tanh(zr*.6)*baza.lin(.35,1.,q))*w
    if raza: v[:,2]-=6*baza.lin(raza*.8+.15,raza*.8+2.2,v[:,1]+y)  # în spate stânca coboară: prin apă se vede lacul, nu piatra
    v+=[x,y,z]; me.vertices.foreach_set('co',v.astype(np.float32).ravel()); me.update(); a=me.attributes.new('strambat','FLOAT','POINT'); a.data.foreach_set('value',intindere(me,v).astype(np.float32)); o=bpy.data.objects.new('piatra',me); bpy.context.scene.collection.objects.link(o)
    finisaj(o,asp,val,sat,14*marime)
    return o
def moale(f,r=26):
    """Copia neclară a fotografiei, cu un disc, ca la un obiectiv: camera o vede pe ea, iar sticla o vede pe cea clară. Așa stânca poate rămâne clară în adâncime. Tot numai pentru sticlă, fotografia e întinsă în jurul părții albastre: altfel apa adună în ea malul maro."""
    g=f[:-4]+'-moale.png'
    if not os.path.exists(g):
        im=bpy.data.images.load(f); w,h=im.size; a=np.empty(w*h*4,np.float32); im.pixels.foreach_get(a); a=a.reshape(h,w,4)[:,:,:3]**2.2; k=4; a=a[:h//k*k,:w//k*k].reshape(h//k,k,w//k,k,3).mean((1,3)); r=r/k; q=int(r+1); y,x=np.mgrid[-q:q+1,-q:q+1]; d=np.clip(r+.5-np.hypot(x,y),0,1); d/=d.sum(); p=np.pad(a,((q,q),(q,q),(0,0)),'reflect'); o=sum(d[i,j]*p[i:i+a.shape[0],j:j+a.shape[1]] for i in range(2*q+1) for j in range(2*q+1) if d[i,j]>0)
        n=bpy.data.images.new('moale',a.shape[1],a.shape[0]); b=np.ones((*a.shape[:2],4),np.float32); b[:,:,:3]=o**(1/2.2); n.pixels.foreach_set(b.ravel()); n.filepath_raw=g; n.file_format='PNG'; n.save(); bpy.data.images.remove(im)
    return g
def fotografie(f,lat,u0,orizont,ochi,y=60,ev=1.,jos=0.):
    """Fotografia din spate, ca un perete care luminează, continuat prin oglindire (sticla vede și în lateral): `lat` e lățimea ei întreagă, `u0` ce punct al ei stă în mijloc, `orizont` cât de sus e malul de departe în ea, `ochi` la ce înălțime ajunge el, `jos` cu cât mai jos se uită sticla în ea (spre apa turcoaz)."""
    m=baza.Mat('foto'); u=m.nod('ShaderNodeTexCoord'); mp=m.nod('ShaderNodeMapping',{0:u.outputs['UV']}); mp.inputs['Scale'].default_value=(.3,1,1); mp.inputs['Location'].default_value=(.44-.3*u0,-jos,0); t=m.nod('ShaderNodeTexImage',{0:mp.outputs[0]}); t.image=bpy.data.images.load(f); t.extension='MIRROR'; h,w=t.image.size[1],t.image.size[0]; inalt=lat*h/w; t2=m.nod('ShaderNodeTexImage',{0:u.outputs['UV']}); t2.image=bpy.data.images.load(moale(f)); t2.extension='MIRROR'; lp=m.nod('ShaderNodeLightPath'); mx=m.nod('ShaderNodeMix'); mx.data_type='RGBA'; m.L.new(lp.outputs['Is Camera Ray'],mx.inputs[0]); m.L.new(t.outputs[0],mx.inputs[6]); m.L.new(t2.outputs[0],mx.inputs[7]); e=m.nod('ShaderNodeEmission',{'Color':mx.outputs[2],'Strength':ev}); m.L.new(e.outputs[0],m.out.inputs[0])
    x0=-lat*u0; z0=ochi-inalt*orizont; o=baza.retea('foto',[(x0-2*lat,y,z0-inalt),(x0+3*lat,y,z0-inalt),(x0+3*lat,y,z0+1.5*inalt),(x0-2*lat,y,z0+1.5*inalt)],[(0,1,2,3)],mat=m.m,neted=False); l=o.data.uv_layers.new()
    for i,q in enumerate([(-2,-1),(3,-1),(3,1.5),(-2,1.5)]): l.data[i].uv=q
    o.visible_shadow=False; o.visible_diffuse=False; return o
def natura(C):
    s=bpy.context.scene
    for k in C['pietre']: piatra(**k)
    fotografie(**C['foto'])
    baza.cer('lago_disola',math.radians(float(C.get('rot',71))),C.get('cer',1.45))  # cerul fotografiat are și soarele, din stânga față
def camera(blat,masa=False):
    """Încăperea în care stau dozatoarele: perete, plintă, parchet sau blat, plantă, lumină de fereastră. Podeaua ori blatul e la z=0; `masa` = blat alb și adânc, fără dulapuri."""
    B=baza; scena=bpy.context.scene; YP=7. if not blat else 6.2 if masa else 3.3; J=0 if not blat else -9.
    def poza(m,a,k,placa,cul,rot=0,cutie=True):
        g=m.nod('ShaderNodeNewGeometry'); mp=m.nod('ShaderNodeMapping',{'Vector':g.outputs['Position'],'Scale':(1/placa,)*3,'Rotation':(0,0,rot)}); t=m.nod('ShaderNodeTexImage',{'Vector':mp.outputs[0]}); t.image=bpy.data.images.load(f'{B.R}/ph/tex/{a}-{k}.jpg',check_existing=True); t.image.colorspace_settings.name='sRGB' if cul else 'Non-Color'
        if cutie: t.projection='BOX'; t.projection_blend=.2
        return t.outputs[0]
    def mat(nume,a,placa,cul,cat,relief,asp,rot=0,strat=0):
        m=B.Mat(nume); c=poza(m,a,'culoare',placa,True,rot); c=m.mix(cat,c,cul,'MIX' if cat<1 else 'MULTIPLY') if cul else c; r=m.mate('MULTIPLY',poza(m,a,'asprime',placa,False,rot),asp); u=m.nod('ShaderNodeBump',{'Height':poza(m,a,'relief',placa,False,rot),'Distance':relief}); b=m.nod('ShaderNodeBsdfPrincipled',{'Base Color':c,'Roughness':r,'Normal':u.outputs[0],'Coat Weight':strat,'Coat Roughness':.25}); m.L.new(b.outputs[0],m.out.inputs[0]); return m.m
    def vopsit(nume,c,asp=.4):
        m=B.Mat(nume); b=m.nod('ShaderNodeBsdfPrincipled',{'Base Color':(*c,1),'Roughness':asp}); m.L.new(b.outputs[0],m.out.inputs[0]); return m.m
    def lada(x,y,z,lx,ly,lz,m,raza=.03):
        bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z)); o=bpy.context.object; o.scale=(lx,ly,lz); bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); o.data.materials.append(m); b=o.modifiers.new('b','BEVEL'); b.width=raza; b.segments=4; o.data.shade_smooth(); o.modifiers.new('n','WEIGHTED_NORMAL'); return o
    perete=mat('perete','painted_plaster_wall',26,(.50,.63,.69),.80,.02,1.); B.retea('perete',[(-60,YP,J),(60,YP,J),(60,YP,30),(-60,YP,30)],[(0,1,2,3)],mat=perete,neted=False)
    podea=mat('podea','laminate_floor_02',22,None,0,.012,.8,0,.12); B.retea('podea',[(-60,-60,J),(60,-60,J),(60,YP,J),(-60,YP,J)],[(0,1,2,3)],mat=podea,neted=False); alb=vopsit('plinta',(.74,.76,.77))
    if masa: lada(0,-.4,-.2,60,13.2,.4,vopsit('blat',(.66,.735,.775),.2),.05)
    elif not blat: lada(0,YP-.08,.42,120,.16,.84,alb,.04)
    else:
        lada(0,.15,-.2,60,6.1,.4,mat('blat','oak_veneer_01',17,(.36,.225,.115),.45,.003,.75,math.pi/2,.2),.05); lada(0,.35,-4.7,60,5.6,8.5,vopsit('umbra',(.05,.055,.06)),.01)
        for i in range(-4,5): lada(i*6.-1.9,-2.5,-4.75,5.94,.2,8.5,alb,.035)
    q=B.aduce('potted_plant_04',lambda o:True); r=4.3 if not blat else 4.6 if masa else 3.9
    for o in q.objects:
        n=o.copy(); n.parent=None; k=10*(2.6 if not blat else 1.25); n.scale=(k,)*3; n.location=(r,3.6 if not blat else 4.2 if masa else 1.2,0); n.rotation_euler=(0,0,.7); scena.collection.objects.link(n); print('planta',o.name,[round(v*k,2) for v in o.dimensions],flush=True)
    w=B.cer('lebombo',math.radians(CAM.get('rot',95)),CAM.get('cer',1.75 if masa else 1.6))
    if masa:  # parchetul camerei fotografiate ar îngălbeni apa din pahare
        nt=w.node_tree; b=nt.nodes['Background']; f=b.inputs[0].links[0].from_socket; h=nt.nodes.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value=.35; x=nt.nodes.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs[0].default_value=1; x.inputs[7].default_value=(.95,1,1.045,1); nt.links.new(f,h.inputs['Color']); nt.links.new(h.outputs[0],x.inputs[6]); nt.links.new(x.outputs[2],b.inputs[0])
    # soarele intrat pe fereastră: ochiurile ei, proiectate pe perete și pe podea
    d=Vector((.80,.62,-.42)).normalized(); u=Vector((-d.y,d.x,0)).normalized(); v=d.cross(u); c0=Vector((2.9,YP,8.6 if not blat else 4.9 if masa else 6.2))-d*24
    for i in range(2):
        for j in range(3):
            a=bpy.data.lights.new('ochi','AREA'); a.shape='RECTANGLE'; a.size=2.5; a.size_y=2.9; a.spread=math.radians(2.2); a.energy=CAM.get('soare',40 if masa else 26); a.color=(1,.90,.76); o=bpy.data.objects.new('ochi',a); scena.collection.objects.link(o); o.location=c0+u*(i-.5)*2.85+v*(j-1)*3.25; o.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
CAM={}
PIATRA='coast_rocks_05'
def scene(fi):
    """Cadrele: înălțimea vizibilă, centrul, deplasarea și decorul fiecăruia."""
    F=os.path.abspath('foto/lac.png')
    def cadru(h,c,u=.5,rot=2.6,m=.42,raza=2.,dep=0,lat=None,px=0,py=.8,jos=0.,**alt):
        """`u` ce parte a lacului se vede, `rot`/`m`/`px`/`py` cum stă stânca, `raza` cât loc plat au produsele."""
        return h,c,dep,dict(foto=dict(f=F,jos=jos,lat=lat or 122*max(h/6.3,.62),u0=u,orizont=.46,ochi=c-4.62+max(.207,.24-.0052*h)*h*77/17),pietre=[dict(cheie=PIATRA,marime=m,rot=rot,raza=raza,x=px,y=py,asp=1.,val=.98,sat=.85)],**alt)
    mica=lambda h,u,rot: cadru(h*1.55,h*.44,u,rot,m=.17+.06*h/2,raza=.33+.045*h,py=.25)
    return {
     'produs-bidon':cadru(6.3,1.65,.5,raza=1.4),
     'produs-bidon-6':cadru(5.6,1.45,.33,rot=2.75,m=.37,raza=1.25,py=.7),
     'produs-bidon-19':cadru(7.4,1.95,.60,rot=2.6,m=.5,raza=1.8,py=.9),
     'produs-bidon-pahar':cadru(6.6,1.65,.42,rot=2.6,m=.5,raza=2.0),
     'produs-bax':cadru(6.6,1.35,.55,rot=2.6,m=.5,raza=1.95),
     'produs-sticla-025':mica(1.60,.47,2.6),'produs-sticla-033':mica(1.78,.53,2.75),'produs-sticla-05':mica(2.08,.38,2.6),'produs-sticla-075':mica(2.45,.57,2.6),
     'produs-sticla-1':mica(2.70,.50,2.75),'produs-sticla-15':mica(3.14,.35,2.6),'produs-sticla-2':mica(3.38,.60,2.75),
     'oferta-birou':cadru(8.0,1.55,.5,m=.75,raza=4.,py=1.2),
     'oferta-bidoane':cadru(6.7,1.65,.45,m=.6,raza=2.6,py=1.),
     'sanatate':cadru(3.6,.78,.45,m=.46,raza=1.2,py=.7,jos=.12),
     'banner-bidon':cadru(6.2,1.7,.5,dep=.52,m=.6,raza=2.2,px=-1.2,py=1.,lat=150),
     'banner-bax':cadru(6.4,1.5,.42,dep=.5,m=.78,raza=4.,py=1.2,lat=150),
     'pompa-manuala':cadru(4.5,4.95,.5,raza=2.5,m=.5),
     'pompa-electrica':cadru(4.3,4.9,.40,raza=2.5,m=.5),
     'pahare':cadru(3.7,.98,.45,m=.46,raza=1.5,py=.7),
    }
