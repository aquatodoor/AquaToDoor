"""Decorul natural al produselor: o stâncă udă în apă limpede, munți în ceața dimineții,
verdeață, un inel de lumină în spate unde line în jurul stâncii și stropi mici în aer. Unitatea: decimetrul;
produsele stau la z=0, apa e mai jos. Modelele și fundalurile: vezi README.md."""
import bpy,sys,os,math,numpy as np
from mathutils import Vector,Matrix,Euler
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','peisaje'))
baza=None
def porneste(natura):
    global baza
    os.chdir(natura); import baza as b; baza=b; return b
def _ud(col,asp=.55,haina=.5,nivel=None):
    """Pelicula de apă de pe piatră: mai netedă, cu o haină lucioasă; sub `nivel` e și mai închisă."""
    for m in {m for o in col.objects for m in o.data.materials if m}:
        nt=m.node_tree
        for b in [n for n in nt.nodes if n.type=='BSDF_PRINCIPLED']:
            r=b.inputs['Roughness']
            if r.is_linked: f=r.links[0].from_socket; x=nt.nodes.new('ShaderNodeMath'); x.operation='MULTIPLY'; x.inputs[1].default_value=asp; nt.links.new(f,x.inputs[0]); nt.links.new(x.outputs[0],r)
            else: r.default_value*=asp
            b.inputs['Coat Weight'].default_value=haina; b.inputs['Coat Roughness'].default_value=.12
            i=b.inputs['Base Color']
            if nivel is not None and i.is_linked:
                f=i.links[0].from_socket; g=nt.nodes.new('ShaderNodeNewGeometry'); s=nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(g.outputs['Position'],s.inputs[0]); mr=nt.nodes.new('ShaderNodeMapRange'); mr.interpolation_type='SMOOTHSTEP'; nt.links.new(s.outputs[2],mr.inputs[0])
                mr.inputs[1].default_value=nivel+.02; mr.inputs[2].default_value=nivel+.34; mr.inputs[3].default_value=.42; mr.inputs[4].default_value=1
                h=nt.nodes.new('ShaderNodeHueSaturation'); nt.links.new(mr.outputs[0],h.inputs['Value']); nt.links.new(f,h.inputs['Color']); nt.links.new(h.outputs[0],i)
    return col
def _plan(nume,mat,nx,ny,x0,x1,y0,y1,fn,xc=0):
    u=np.linspace(-1,1,nx); x=xc+(x1-x0)/2*(.45*u+.55*u**5); y=y0+(y1-y0)*np.linspace(0,1,ny)**1.7; X,Y=np.meshgrid(x,y); return baza.retea(nume,np.stack([X,Y,fn(X,Y)],-1).reshape(-1,3),baza.grila(*X.shape),mat=mat)
def lichid():
    """Apa limpede."""
    m=baza.Mat('lichid'); g=m.nod('ShaderNodeBsdfGlass',{'IOR':1.333,'Roughness':0,'Color':(.985,.998,1,1)}); t=m.nod('ShaderNodeBsdfTransparent',{'Color':(.94,.985,.99,1)}); lp=m.nod('ShaderNodeLightPath'); x=m.nod('ShaderNodeMixShader',{0:lp.outputs['Is Shadow Ray'],1:g.outputs[0],2:t.outputs[0]}); m.L.new(x.outputs[0],m.out.inputs[0]); return m.m
def piatra(cheie,raza,apa,rot=0,marime=1.,x=0,y=0,z=0,sx=1.,sy=1.,sz=1.,inclin=0.,plat=.035,sam=1,vf=None):
    """O stâncă scanată, cu proporțiile ei. Dacă `raza` nu e zero, vârful e tocit la z=0 cât să stea drept produsele."""
    src=PIETRE[cheie]; me=src.data.copy(); n=len(me.vertices); v=np.empty(n*3); me.vertices.foreach_get('co',v); v=v.reshape(-1,3); v-=(v.max(0)+v.min(0))/2
    M=np.array(Euler((inclin,0,rot)).to_matrix()); v=(v*np.array([sx,sy,sz]))@M.T*10*marime
    if raza:
        q=np.hypot(v[:,0]/(raza*(vf or 1)),v[:,1]/raza); sus=q<1; V_=v[sus]; g=np.round(V_[:,:2]/.22).astype(int); u,inv=np.unique(g,axis=0,return_inverse=True); mx=np.full(len(u),-9.); np.maximum.at(mx,inv.ravel(),V_[:,2]); zt=np.percentile(mx,15)
        ns=plat*(baza.fbm(v[:,0]*1.1,v[:,1]*1.1,4,sam)+.5*baza.fbm(v[:,0]*6,v[:,1]*6,4,sam+3)); zr=v[:,2]-zt; k=.16; h=np.clip(.5+.5*(ns-zr)/k,0,1); jos=ns+(zr-ns)*h-k*h*(1-h)
        nn=np.empty(n*3); me.vertices.foreach_get('normal',nn); nn=nn.reshape(-1,3)@M.T; w=baza.lin(1.10,.80,q)*baza.lin(.45,.8,nn[:,2])*baza.lin(-.55,-.2,zr); v[:,2]=jos*(1-w)+np.maximum(jos,ns-.03)*w-.02
    v+=[x,y,z if raza else apa+z]; me.vertices.foreach_set('co',v.astype(np.float32).ravel()); me.update(); o=bpy.data.objects.new('piatra',me); bpy.context.scene.collection.objects.link(o); return o
def plutire(P0):
    """Funcția care spune cât de sus e piatra într-un punct."""
    from mathutils.bvhtree import BVHTree
    B=[BVHTree.FromPolygons([tuple(q.co) for q in o.data.vertices],[tuple(p.vertices) for p in o.data.polygons]) for o in P0]
    def f(x,y):
        z=-99
        for b in B:
            h=b.ray_cast(Vector((x,y,20)),Vector((0,0,-1)))
            if h[0] is not None: z=max(z,h[0].z)
        return z
    return f
def picuri(P,R,mat,rng):
    V=[];F=[];q=0; bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3,radius=1); o=bpy.context.object; me=o.data; b=np.empty(len(me.vertices)*3); me.vertices.foreach_get('co',b); b=b.reshape(-1,3); t=np.empty(len(me.polygons)*3,int); me.polygons.foreach_get('vertices',t); t=t.reshape(-1,3); bpy.data.objects.remove(o)
    for p,r in zip(P,R):
        d=rng.normal(size=3); d/=np.linalg.norm(d); l=1+abs(rng.normal(0,.22)); u=b+np.outer(b@d,d)*(l-1); u=u*(1+.06*np.sin(b[:,:1]*3+rng.uniform(0,6))); V.append(u*r+p); F.append(t+q); q+=len(b)
    return baza.retea('picuri',np.concatenate(V),np.concatenate(F),mat=mat)
def inel(raza,z,y,gros,tarie,x=0):
    m=baza.Mat('inel'); g=m.nod('ShaderNodeNewGeometry'); s=m.nod('ShaderNodeSeparateXYZ',{0:g.outputs['Position']}); a=m.mate('ARCTAN2',m.mate('SUBTRACT',s.outputs[2],z),m.mate('SUBTRACT',s.outputs[0],x)); v=m.mate('MULTIPLY_ADD',m.mate('COSINE',m.mate('SUBTRACT',a,2.15)),.36,.64)
    e=m.nod('ShaderNodeEmission',{'Color':(.93,.985,1,1),'Strength':m.mate('MULTIPLY',v,tarie)}); m.L.new(e.outputs[0],m.out.inputs[0]); bpy.ops.mesh.primitive_torus_add(major_radius=raza,minor_radius=gros,major_segments=300,minor_segments=16,location=(x,y,z),rotation=(math.pi/2,0,0)); o=bpy.context.object; o.name='inel'; o.data.materials.append(m.m); o.data.shade_smooth(); o.visible_diffuse=False; o.visible_shadow=False; return o
def fundal(f,apa,lat,x,y,ras,zs,halo):
    """Peisajul de departe: o imagine care luminează, cu cerul mai deschis în jurul produsului."""
    m=baza.Mat('fundal'); u=m.nod('ShaderNodeTexCoord'); t=m.nod('ShaderNodeTexImage',{0:u.outputs['UV']}); t.image=bpy.data.images.load(f); t.extension='MIRROR'; h,w=t.image.size[1],t.image.size[0]; inalt=lat*h/w
    g=m.nod('ShaderNodeNewGeometry'); d=m.nod('ShaderNodeVectorMath',{0:g.outputs['Position'],1:(ras,y,zs)},operation='DISTANCE'); k=m.mate('EXPONENT',m.mate('MULTIPLY',m.mate('POWER',m.mate('DIVIDE',d.outputs['Value'],halo[0]),2),-1)); c=m.mix(m.mate('MULTIPLY',k,halo[1]),t.outputs[0],(1,1,.985))
    e=m.nod('ShaderNodeEmission',{'Color':c,'Strength':1.0}); m.L.new(e.outputs[0],m.out.inputs[0]); o=baza.retea('fundal',[(x-lat*2.5,y,apa),(x+lat*2.5,y,apa),(x+lat*2.5,y,apa+inalt),(x-lat*2.5,y,apa+inalt)],[(0,1,2,3)],mat=m.m,neted=False)
    l=o.data.uv_layers.new(); 
    for i,q in enumerate([(-2,0),(3,0),(3,1),(-2,1)]): l.data[i].uv=q
    o.visible_shadow=False; return o
PIETRE=None
BUCLA=96; POZA=17  # cadrele buclei și clipa fotografiei
def natura(C):
    """C: apa (nivelul), piatra (listă de argumente), inel, fundal, unde, picuri, plante, bolovani, fructe."""
    global PIETRE
    b=baza; rng=np.random.default_rng(C.get('sam',3)); s=bpy.context.scene; apa=C['apa']; LQ=lichid()
    PIETRE={}
    for a,sat,val in(('namaqualand_boulder_05',.42,.68),('namaqualand_boulder_06',.16,1.15),('namaqualand_boulder_04',.14,1.05)):
        q=b.aduce(a,lambda o:o.endswith('LOD0')); b.ton(q,sat,val,spre=(.36,.42,.44),cat=.24,muschi=C.get('muschi',.30)); _ud(q,.62,.35,apa); PIETRE[a[-2:]]=q.objects[0]
    P0=[piatra(**{'apa':apa,**k}) for k in C['piatra']]; sus=plutire(P0)
    for k in C.get('bolovani',[]): piatra(**{'apa':apa,'raza':0,**k})
    # fundul apei și apa
    L=C.get('lat_',46); X0_=C.get('xc',0)
    f=b.Mat('fund'); co=f.nod('ShaderNodeNewGeometry').outputs['Position']; im=f.img('ganges_river_pebbles_Diffuse',co,.10); c=f.mix(.55,im,(.13,.40,.47)); bs=f.nod('ShaderNodeBsdfPrincipled',{'Base Color':f.mix(1.,c,(1.0,1.1,1.1),'MULTIPLY'),'Roughness':.6}); f.L.new(bs.outputs[0],f.out.inputs[0])
    _plan('fund',f.m,420,260,-L,L,-9,64,lambda X,Y:apa-1.0-.5*b.lin(4,30,Y)+.22*b.fbm(X/1.7,Y/1.7,4,5),X0_); ux,uy,ur=C['unde']
    def buclat(f,faza): # zgomot care se întoarce de unde a plecat
        s_=0;p_=0
        for j in(0,.5): q=(faza+j)%1; w_=1-abs(2*q-1); s_=s_+w_*f(j*31+q); p_+=w_*w_
        return s_/math.sqrt(p_)
    def val(X,Y,faza=0):
        z=.030*buclat(lambda d:b.fbm(X/1.5+d*.35,Y/.95-d*.5,4,2),faza)+.010*buclat(lambda d:b.fbm(X/.32+d*1.2,Y/.24-d*1.6,3,6),faza)
        q=np.hypot((X-ux)/1.5,(Y-uy)*1.15)-ur; z=z+.016*np.sin(q*8-faza*4*math.pi)*np.exp(-np.abs(q)*.55)*b.lin(-.6,.1,q)  # unde care pornesc de la stâncă
        return apa+z/(1+np.maximum(Y-6,0)*.05)
    oa=_plan('apa',LQ,1700,1100,-L,L,-9,60.2,lambda X,Y:val(X,Y,POZA/BUCLA),X0_); oa.visible_shadow=False; oa.pass_index=1
    fundal(C['fundal'][0],apa,C['fundal'][1],C['fundal'][2],60,0,C.get('zs',2.2)+1.5,C.get('halo',(11,.5)))
    if C.get('inel'): inel(*C['inel'])
    # stropi: x, y, z, viteza pe x, clipa de vârf (cadre), raza
    PD=[];RD=[]
    for n,(x,y,z,sx,sz,nr,rm) in enumerate(C['picuri']):
        PD.append(np.stack([rng.normal(x,sx,nr),rng.normal(y,.45,nr),z+np.abs(rng.normal(0,sz,nr)),rng.normal(0,.5,nr)+(1 if n else -1)*.35,rng.normal(0,5,nr)+n*5],1)); RD.append(np.clip(rng.lognormal(math.log(rm),.55,nr),rm*.35,rm*2.8))
    PD=np.concatenate(PD); RD=np.concatenate(RD); liber=np.ones(len(PD),bool)
    for x,y,q in C['talpi']: liber&=np.hypot(PD[:,0]-x,PD[:,1]-y)>q*1.12  # nu prin produse
    PD=PD[liber]; RD=RD[liber]
    def cadru(t):
        """Clipa `t` din buclă: undele se întorc de unde au plecat, stropii zboară pe arcul lor."""
        for o in [o for o in bpy.data.objects if o.name.startswith('picuri')]: me=o.data; bpy.data.objects.remove(o); bpy.data.meshes.remove(me)
        Q=[]
        for k in(0,1): # al doilea rând de stropi îi refolosește pe primii, cu altă ordine
            d=((t-POZA-PD[:,4]-k*BUCLA/2+BUCLA/2)%BUCLA-BUCLA/2)/24; p=PD[:,:3].copy()
            if k: p[:,2]=apa+(p[::-1,2]-apa)*.9
            p[:,0]+=PD[:,3]*d; p[:,2]-=4.9*d*d; Q.append((p,(p[:,2]>apa+.03)&(np.abs(d)<.8)))
        pp=np.concatenate([q for q,_ in Q]); ok=np.concatenate([m for _,m in Q])
        if ok.any(): picuri(pp[ok],np.concatenate([RD,RD])[ok],LQ,np.random.default_rng(9)).pass_index=1
        me=oa.data; v=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',v); v=v.reshape(-1,3); v[:,2]=val(v[:,0],v[:,1],(t%BUCLA)/BUCLA); me.vertices.foreach_set('co',v.ravel()); me.update()
    cadru(POZA)
    # mușchi și plante: smocuri dese, cu rădăcina în piatră
    cols={}; lod=lambda o:o.endswith('LOD0') and 'geo' not in o
    Q={'feriga':('fern_02',lambda o:o.startswith('fern_02_'),1.05,1.25,.5),'macris':('shrub_sorrel_01',lambda o:o[-1] in 'abcde',1.05,1.35,.5),'menta':('nettle_plant',lambda o:lod(o) and 'small' not in o,1.05,1.35,.49),'mic':('nettle_plant',lambda o:lod(o) and 'small' in o,1.05,1.4,.49),'iarba':('grass_medium_02',lambda o:o[-1] in 'abc',1.05,1.35,.5),'muschi':('moss_01',lambda o:o.startswith('moss_01_') and 'LOD0' in o and 'geo' not in o and 'tall' not in o,1.1,2.1,.485),'lamaie':('lemon',lambda o:True,1.05,1.12,.5),'lime':('food_lime_01',lambda o:True,1.05,1.1,.5)}
    def col(n):
        if n not in cols: q=Q[n]; cols[n]=b.ton(b.aduce(*q[:2],n),q[2],q[3],q[4])
        return cols[n]
    for i,(n,x,y,nr,im,sc) in enumerate(C.get('smocuri',[])):
        P=[];A_=[];S_=[]
        while len(P)<nr:
            a=rng.uniform(0,6.283); d=im*math.sqrt(rng.random()); px,py=x+d*math.cos(a),y+d*math.sin(a)*.7; z=sus(px,py)
            if z<apa+.12: z=apa+.1
            if any(math.hypot(px-u,py-v)<w*.92 for u,v,w in C['talpi']): 
                if rng.random()<.97: continue
            P.append((px,py,z-.03)); k=.35*d/max(im,.01); A_.append((-math.sin(a)*-k*rng.uniform(.4,1),math.cos(a)*-k*-rng.uniform(.4,1),rng.uniform(0,6.283))); S_.append(sc*rng.uniform(.7,1.15)*(1-.25*d/max(im,.01)))
        b.imprastie(f'{n}{i}',col(n),np.array(P),np.array(A_)*[1,1,1],S_)
    for n,x,y,z,sc,ix,iy,rz,i in C.get('fructe',[]): c=col(n); z=max(sus(x+q*.12,y) for q in(-1,0,1))+z*sc/10-.02; b.imprastie(f'{n}{x}',c,np.array([[x,y,z]]),np.array([[ix,iy,rz]]),[sc],[i%len(c.objects)])
    if C.get('muschi',.30)>0:
        PM=[];NM=[];dep=bpy.context.evaluated_depsgraph_get()
        for o in P0:
            me=o.data; n=len(me.vertices); v=np.empty(n*3); me.vertices.foreach_get('co',v); v=v.reshape(-1,3)+np.array(o.location); me.calc_loop_triangles(); t=np.empty(len(me.loop_triangles)*3,np.int32); me.loop_triangles.foreach_get('vertices',t); t=t.reshape(-1,3)
            e1=v[t[:,1]]-v[t[:,0]]; e2=v[t[:,2]]-v[t[:,0]]; nn=np.cross(e1,e2); ar=np.linalg.norm(nn,axis=1); nn/=ar[:,None]+1e-12; k=rng.choice(len(t),int(min(240000,ar.sum()/2*2600)),p=ar/ar.sum()); u=rng.random((len(k),2)); u[u.sum(1)>1]=1-u[u.sum(1)>1]; p=v[t[k,0]]+e1[k]*u[:,:1]+e2[k]*u[:,1:]; nk=nn[k]
            liber=np.ones(len(p),bool)
            for x,y,r in C['talpi']: liber&=np.hypot(p[:,0]-x,p[:,1]-y)>r
            g=b.lin(.05,.34,b.fbm(p[:,0]/1.1+p[:,2],p[:,1]/1.1-p[:,2],4,33)+.55*(nk[:,2]-.55)+C.get('verde',.0))*(p[:,2]>apa+.22)*(nk[:,2]>.15); kk=(rng.random(len(p))<g)&liber; PM.append(p[kk]); NM.append(nk[kk])
        PM=np.concatenate(PM); NM=np.concatenate(NM); rz=rng.uniform(0,6.28,len(PM)); cz,sz=np.cos(rz),np.sin(rz); nx=NM[:,0]*cz+NM[:,1]*sz; ny=-NM[:,0]*sz+NM[:,1]*cz; b.imprastie('muschi',col('muschi'),PM-.01*NM,np.stack([np.arctan2(-ny,np.maximum(NM[:,2],.05)),np.arcsin(np.clip(nx,-1,1)),rz],1),rng.uniform(3.0,5.6,len(PM))*(.55+.75*b.lin(-.1,.5,b.fbm(PM[:,0]*2.2,PM[:,1]*2.2+PM[:,2],3,9)))); print('muschi',len(PM),flush=True)
    # cerul care luminează și soarele din spate
    w=b.cer('kloofendal_43d_clear_puresky',math.radians(C.get('rot',20)),C.get('cer',.6))
    a=bpy.data.lights.new('soare','SUN'); a.energy=C.get('soare',4.6); a.angle=math.radians(3.5); a.color=(1,.95,.86); o=bpy.data.objects.new('soare',a); s.collection.objects.link(o); o.rotation_euler=(Vector((0,0,0))-Vector(C.get('sensoare',(-8.5,1.6,6.2)))).to_track_quat('-Z','Y').to_euler()
    for n in cols:
        if n not in('lamaie','lime','muschi'):
            for o in cols[n].objects: o.pass_index=2  # frunzele, pentru harta scenei animate
    return cadru
def stralucire():
    """Lumina care se revarsă în jurul inelului și al reflexiilor tari."""
    s=bpy.context.scene; g=bpy.data.node_groups.new('post','CompositorNodeTree'); s.compositing_node_group=g; g.interface.new_socket('Image',in_out='OUTPUT',socket_type='NodeSocketColor')
    r=g.nodes.new('CompositorNodeRLayers'); o=g.nodes.new('NodeGroupOutput'); n=g.nodes.new('CompositorNodeGlare')
    for k,v in {'Type':'Bloom','Threshold':1.15,'Strength':.32,'Size':.62,'Quality':'High'}.items():
        if k in n.inputs: n.inputs[k].default_value=v
    g.links.new(r.outputs[0],n.inputs[0]); g.links.new(n.outputs[0],o.inputs[0])
def straturi():
    """Adâncimea și felul fiecărui punct (1 apă, 2 frunze), pentru harta scenei animate: harta.py."""
    s=bpy.context.scene; s.compositing_node_group=None; v=s.view_layers[0]; v.use_pass_z=True; v.use_pass_object_index=True; im=s.render.image_settings
    if hasattr(im,'media_type'): im.media_type='MULTI_LAYER_IMAGE'
    im.file_format='OPEN_EXR_MULTILAYER'; im.color_depth='16'; im.exr_codec='ZIP'
def scene(fi):
    """Cadrele: înălțimea vizibilă, centrul, deplasarea și decorul fiecăruia."""
    V=os.path.abspath('viu')+'/'; LAC=V+'fundal-lac.png'; VALE=V+'fundal-vale.png'
    B_DEP=lambda o=0:[dict(cheie='06',x=-8+o,y=14,z=.2,marime=.34,rot=1.4),dict(cheie='04',x=8+o,y=17,z=.5,marime=.20,rot=.6),dict(cheie='04',x=-14+o,y=24,z=.8,marime=.26,rot=2.2),dict(cheie='05',x=13+o,y=24,z=.6,marime=.5,rot=.2)]
    def ved(r,k=1.,m=None,fund=(LAC,54,-4),inel=None,talpi=None,dx=0.,lat=1.,rp=0.,plante=1,verde=0.,fructe=(),apa=-1.05,bol=None,vf=None,**alt):
        """O stâncă pe care încap produsele (rază `r`) cu tot ce o înconjoară; `k` micșorează decorul la sticlele mici."""
        a=apa*k; m=m or r*.265; e=m*6.8*lat; q=k**.45
        S0=[('feriga',-e*.80,1.15*k,3,.25*k,2.9*q),('feriga',e*.80,1.25*k,3,.25*k,2.7*q),('macris',-e*.60,.35*k,16,.42*k,9*q),('macris',e*.62,.15*k,14,.38*k,9*q),('menta',-e*.50,1.05*k,6,.30*k,6.2*q),('menta',e*.50,.95*k,5,.28*k,5.8*q),('mic',e*.42,-.70*k,9,.32*k,7*q),('mic',-e*.40,-.75*k,8,.32*k,7*q),('iarba',-e*.74,.9*k,5,.25*k,4.6*q),('iarba',e*.76,.8*k,5,.25*k,4.4*q)] if plante else []
        pi=[dict(cheie='05',raza=r,marime=m,rot=rp,x=dx,y=-.12*k,sx=lat,vf=vf,sy=1.45),dict(cheie='06',raza=0,marime=.20*k,x=dx-e*.80,y=-.75*k,z=.02*k,rot=1.2),dict(cheie='06',raza=0,marime=.15*k,x=dx+e*.86,y=-.55*k,z=-.05*k,rot=2.6),dict(cheie='04',raza=0,marime=.055*k,x=dx+e*.52,y=-1.75*k,z=-.12*k,rot=.4)]
        g=dict(apa=a,piatra=pi,talpi=talpi or [(dx,0,r*.72)],fundal=fund,unde=(dx,0,e*.5),picuri=[(dx-e*.66,.3*k,a+.35*k,e*.13,1.5*k,130,.022*k**.85),(dx+e*.66,.3*k,a+.35*k,e*.13,1.5*k,130,.022*k**.85)],verde=verde,
          smocuri=[(n,x+dx,*w) for n,x,*w in S0],fructe=[(n,x+dx,*w) for n,x,*w in fructe],bolovani=B_DEP(dx) if bol is None else bol,zs=2.3*k)
        if inel: g['inel']=(inel[0],inel[1],3.2*k,.013*k,11,dx)
        return {**g,**alt}
    LIBER=[dict(cheie='04',x=8,y=17,z=.5,marime=.20,rot=.6),dict(cheie='05',x=13,y=24,z=.6,marime=.5,rot=.2)]  # stânga rămâne pentru text
    FR=lambda x,y,s=1:('lamaie',x,y,.33,10*s,1.45,.2,.9,0)
    return {
     'produs-bidon':(6.9,1.58,0,ved(1.5,inel=(2.25,2.35),talpi=[(0,0,1.12)])),
     'produs-bidon-pahar':(7.1,1.55,0,ved(2.0,fund=(VALE,54,5),inel=(2.35,2.35),talpi=[(-.45,.2,1.12),(1.15,-.75,.46),(1.9,-.45,.4)],fructe=[FR(1.86,-.35)])),
     'produs-bax':(6.8,1.3,0,ved(1.95,fund=(LAC,54,-12),inel=(2.35,2.0),talpi=[(-.8,.3,.62),(0,0,.62),(.8,-.3,.62),(-.6,.6,.6),(.6,-.6,.6),(.8,.4,.6),(-.8,-.2,.6)],rp=3.14)),
     'produs-sticla-05':(3.5,.74,0,ved(.72,k=.5,fund=(LAC,48,-7),inel=(1.12,1.14),talpi=[(0,0,.40)])),
     'produs-sticla-15':(4.95,1.15,0,ved(.95,k=.72,fund=(LAC,46,8),inel=(1.6,1.7),talpi=[(0,0,.52)],rp=3.14)),
     'oferta-birou':(8.4,1.45,0,ved(2.2,m=.60,vf=1.9,fund=(LAC,60,-3),inel=(3.0,2.25),lat=1.35,talpi=[(-2.4,.3,1.5),(2.4,.5,1.5),(0,-.5,1.12),(-1.6,.1,.6),(1.6,.2,.6)],fructe=[FR(1.35,-1.25),('lime',1.95,-1.35,.3,10,1.5,.1,2.4,0)])),
     'oferta-bidoane':(7.5,1.8,0,ved(2.0,vf=1.2,fund=(VALE,60,4),inel=(2.75,2.3),lat=1.12,talpi=[(-1.15,.55,1.12),(1.05,-.45,1.12)],rp=3.14)),
     'sanatate':(3.9,.72,0,ved(1.05,k=.62,fund=(LAC,52,-4),inel=(1.45,1.15),talpi=[(-.42,-.15,.5),(.62,.25,.42),(-1.15,.1,.4),(1.22,-.35,.36)],fructe=[FR(-1.12,-.02),('lime',1.12,-.30,.3,10,1.5,.1,2.4,0)])),
     'banner-bidon':(6.7,1.7,.52,ved(1.95,fund=(LAC,72,-14),xc=-6,lat_=62,inel=(2.3,2.35),talpi=[(-.35,.1,1.12),(1.3,-.7,.46),(1.98,-.4,.4)],fructe=[FR(1.95,-.35)],halo=(14,.5),bol=LIBER)),
     **{f'erou-{n}':(cad,cen,dep,ved(1.6,m=.46,inel=(2.35,2.35),talpi=[(0,0,1.12)],bol=LIBER if n!='inalt' else None,**w)) for n,cad,cen,dep,w in(
       ('inalt',8.3,1.55,0,dict(fund=(LAC,64,-3))),('lat',7.9,1.35,.34,dict(fund=(LAC,84,-14),xc=-8,lat_=74)),('panoramic',7.3,1.35,.68,dict(fund=(LAC,84,-20),xc=-16,lat_=110)))},
     'banner-bax':(6.9,1.5,.5,ved(2.2,vf=1.6,fund=(VALE,76,-14),xc=-6,inel=(2.7,2.0),lat=1.35,lat_=62,bol=LIBER,talpi=[(-1.6,.35,1.5),(1.65,-.3,1.5),(-.8,.2,.5),(.8,0,.5)])),
    }
