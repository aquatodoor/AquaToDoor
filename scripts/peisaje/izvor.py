"""Izvorul de aproape: un prag de stâncă cu mușchi, o cădere mică și un ochi de apă limpede."""
import sys; sys.path.insert(0,'scripturi'); from baza import *
from mathutils import Matrix,Euler,Vector
import time; T0=time.time()
A=dict(a.split('=') for a in sys.argv[sys.argv.index('--')+1:]); W=int(A.get('w',960));Hp=int(A.get('h',640));SPP=int(A.get('spp',64)); s=goala(); rng=np.random.default_rng(5)
SUS=.62 # înălțimea firului de sus față de ochiul de apă (z=0)
mal=lambda x,y:np.hypot((x-.05)/(1.75+.25*np.sin(3*np.arctan2(y-.6,x)+.7)),(y-.55)/(1.45+.15*np.sin(2*np.arctan2(y-.6,x))))
axs=lambda y:.18+.16*np.sin((y-2)*1.4)+.03*(y-2)
def teren(x,y):
    q=mal(x,y)+.10*fbm(x/.6,y/.6,3,4); b=-.55*lin(1.02,.35,q)+.03*fbm(x/.3,y/.3,4,3)
    tr=lin(2.45,3.15,y+.3*fbm(x/.7,0*x,3,5)); d=np.abs(x-axs(y))
    af=.10*lin(.9,1.25,q)+.10*lin(1.2,2.4,q)+.10*np.clip(np.abs(x)-1.6,0,4)
    up=SUS-.10+.30*lin(.22,.9,d)+.12*np.clip(d-.6,0,5)+.13*np.clip(y-2.4,0,3)+.25*np.clip(y-5.4,0,4)+.10*np.clip(y-9.4,0,30)
    fin=(.10*fbm(x/.9,y/.9,5,6)+.03*fbm(x/.17,y/.17,4,7))*lin(.95,1.4,q)
    return (b+af)*(1-tr)+tr*up+fin
x=np.concatenate([np.linspace(-14,-3.2,240,endpoint=False),np.linspace(-3.2,3.2,1100),np.linspace(3.21,14,240)]);y=np.concatenate([np.linspace(-1.6,4.2,1000),np.linspace(4.21,28,520)]);X,Y=np.meshgrid(x,y);Z=teren(X,Y)
Q=mal(X,Y);ud=np.maximum(lin(1.22,1.02,Q+.1*fbm(X/.3,Y/.3,3,9))*(Y<2.6),lin(.40,.25,np.abs(X-axs(Y)))*lin(2.6,3.0,Y)*lin(5.5,4.5,Y))
m=Mat('sol');co=m.nod('ShaderNodeNewGeometry').outputs['Position'];a=lambda n:m.attr(n).outputs['Fac']
sol=m.mix(m.rampa(m.nod('ShaderNodeTexNoise',{'Vector':co,'Scale':1.6,'Detail':8}).outputs[0],.40,.60),m.mix(.35,m.img('forrest_ground_01_Diffuse',co,.55),(.06,.05,.03)),m.mix(m.nod('ShaderNodeTexNoise',{'Vector':co,'Scale':60,'Detail':4}).outputs[0],(.03,.05,.008),(.10,.14,.03)))
c=m.mix(a('ud'),sol,m.mix(.3,m.img('ganges_river_pebbles_Diffuse',co,.9),(.10,.15,.12)));h=m.mix(a('ud'),m.img('forrest_ground_01_Displacement',co,.55,False),m.img('ganges_river_pebbles_Displacement',co,.9,False));bu=m.nod('ShaderNodeBump',{'Height':h,'Strength':1.,'Distance':.04})
b=m.nod('ShaderNodeBsdfPrincipled',{'Base Color':c,'Roughness':m.mate('SUBTRACT',.92,m.mate('MULTIPLY',a('ud'),.6)),'Normal':bu.outputs[0]});m.L.new(b.outputs[0],m.out.inputs[0])
retea('sol',np.stack([X,Y,Z],-1).reshape(-1,3),grila(*X.shape),dict(ud=ud.ravel()),mat=m.m)
# --- bolovanii, așezați cu mâna: (model, x, y, z, scară, rotz, înclinare x, y)
r1=aduce('rock_moss_set_01',lambda o:'rock0' in o);r2=aduce('rock_moss_set_02',lambda o:'rock' in o and o[-2:].isdigit());bo=aduce('boulder_01',lambda o:o=='boulder_01_LOD0')
ton(r1,.85,.80);ton(r2,.85,.85);ton(bo,.6,.6)
S1={o.name[-2:]:o for o in r1.objects};S2={o.name[-2:]:o for o in r2.objects};mod=lambda k:S1[k] if k in S1 else S2[k]
BOL=[('02',.22,2.42,.02,.50,.2,.02,.0),   # pragul peste care curge
 ('01',-.85,2.45,-.08,.66,1.2,0,.05),('05',1.28,2.40,-.05,.68,.5,.05,-.05),('04',-1.85,2.15,-.12,.66,2.2,0,0),('06',2.25,2.1,-.14,.72,1.0,0,.05),
 ('03',-2.65,1.45,-.12,.66,.3,0,0),('03',2.75,1.15,-.15,.62,2.6,0,0),('05',-.42,3.25,.36,.50,2.,0,0),('01',1.12,3.30,.34,.52,3.6,0,0),('06',-1.55,3.25,.30,.75,.4,0,0),('02',2.35,3.2,.32,.75,1.9,0,0),('04',-2.8,2.9,.05,.85,4.0,0,0),('04',3.3,2.4,.0,.85,5.,0,0),
 ('10',-1.6,1.15,-.17,.40,.4,0,0),('09',1.72,1.35,-.18,.48,2.0,0,0),('12',1.02,1.80,-.20,.42,1.1,0,0),('11',-1.05,1.75,-.22,.36,3.0,0,0),('08',-.38,2.02,-.17,.46,.8,0,0),('07',.80,2.08,-.20,.38,2.2,0,0),('13',-2.05,.25,-.14,.46,1.5,0,0),('10',2.1,.35,-.18,.50,3.3,0,0),('08',.55,1.15,-.66,.45,2.2,0,0),('12',-.55,.95,-.70,.42,.2,0,0),('07',.44,3.12,.50,.20,.6,0,0),('09',-3.0,.3,.02,.5,1,0,0),('07',3.0,.2,.02,.6,2,0,0)]
OB=[]
for i,(k,bx,by,bz,sc,rz,ix,iy) in enumerate(BOL):
    o=bpy.data.objects.new(f'bol{i}',mod(k).data);o.matrix_world=Matrix.LocRotScale(Vector((bx,by,bz)),Euler((ix,iy,rz)),Vector((sc,)*3));s.collection.objects.link(o);OB.append(o)
def varfuri(o):
    me=o.data;n=len(me.vertices);v=np.empty(n*3);me.vertices.foreach_get('co',v);v=v.reshape(-1,3);M=np.array(o.matrix_world);v=v@M[:3,:3].T+M[:3,3]
    me.calc_loop_triangles();t=np.empty(len(me.loop_triangles)*3,np.int32);me.loop_triangles.foreach_get('vertices',t);return v,t.reshape(-1,3)
# mușchi adevărat pe fețele de sus ale bolovanilor
ms_=aduce('moss_01',lambda o:o.startswith('moss_01_') and 'LOD0' in o and 'geo' not in o);ton(ms_,1.0,1.15)
PM=[];NM=[]
for o in OB[:21]:
    v,t=varfuri(o);e1=v[t[:,1]]-v[t[:,0]];e2=v[t[:,2]]-v[t[:,0]];n=np.cross(e1,e2);ar=np.linalg.norm(n,axis=1);n/=ar[:,None]+1e-12;ar/=2
    k=rng.choice(len(t),int(min(60000,ar.sum()*52000)),p=ar/ar.sum());u=rng.random((len(k),2));u[u.sum(1)>1]=1-u[u.sum(1)>1];p=v[t[k,0]]+e1[k]*u[:,:1]+e2[k]*u[:,1:];nn=n[k]
    f=lin(.0,.35,fbm(p[:,0]/.22+p[:,2],p[:,1]/.22-p[:,2],4,33)+.9*(nn[:,2]-.55)+.05)*(p[:,2]>.05)*lin(.10,.22,np.abs(p[:,0]-axs(p[:,1]))+.5*(np.abs(p[:,1]-2.2)>.75)) ;kk=rng.random(len(k))<f;PM.append(p[kk]);NM.append(nn[kk])
PM=np.concatenate(PM);NM=np.concatenate(NM);inc=np.stack([-NM[:,1]*.9,NM[:,0]*.9,rng.uniform(0,6.28,len(PM))],1)
def pe(nume,col,P,sc,inc=.12,af=0.,rot=None): P=np.asarray(P,float);z=teren(P[:,0],P[:,1]);return imprastie(nume,col,np.stack([P[:,0],P[:,1],z-af],1),rotz(len(P),rng,inc) if rot is None else rot,sc)
# rotația XYZ aplică Z ultima, deci înclinarea după normală se calculează în cadrul rotit
cz,sz=np.cos(inc[:,2]),np.sin(inc[:,2]);nx=NM[:,0]*cz+NM[:,1]*sz;ny=-NM[:,0]*sz+NM[:,1]*cz;by=np.arcsin(np.clip(nx,-1,1));bx=np.arctan2(-ny,np.maximum(NM[:,2],.05))
imprastie('muschi',ms_,PM-.002*NM,np.stack([bx,by,inc[:,2]],1),rng.uniform(.7,1.5,len(PM)));print('muschi',len(PM))
def uscat(P): x,y=P[:,0],P[:,1];return P[~((mal(x,y)<1.12)&(y<2.5))&~((np.abs(x-axs(y))<.42)&(y>2.2)&(y<5))]
cp=lambda n,x0,x1,y0,y1:uscat(np.stack([rng.uniform(x0,x1,n),rng.uniform(y0,y1,n)],1))
P=cp(170000,-3.4,3.4,-.9,4.6);P=P[fbm(P[:,0]/.35,P[:,1]/.35,3,12)>-.05];pe('muschisol',ms_,P,rng.uniform(.9,1.9,len(P)),.25)
pie=bpy.data.collections.new('pie')
for a_,k in(('stone_01','stone_01_LOD0'),('rock_07','rock_07_LOD0'),('rock_09','rock_09_LOD0')):
    for o in list(aduce(a_,lambda o,k=k:o==k).objects):pie.objects.link(o)
ton(pie,.65,1.15);n=1500;an=rng.uniform(0,6.28,n);rr=np.sqrt(rng.random(n))*1.12;P=np.stack([.05+1.75*rr*np.cos(an),.55+1.45*rr*np.sin(an)],1);pe('pietris',pie,P,rng.lognormal(-1.75,.55,n),.35,.003)
P=np.stack([axs(yy:=rng.uniform(2.1,5,350))+rng.normal(0,.2,350),yy],1);pe('pietris2',pie,P,rng.lognormal(-1.4,.4,350),.3,.01)
# --- plante
fe=ton(aduce('fern_02',lambda o:o.startswith('fern_02_')),1.0,1.2)
F=np.array([(-1.28,2.85,.62,.66),(1.75,2.80,.62,.70),(-.40,3.0,.82,.5),(.75,3.0,.78,.46),(-2.25,1.75,.15,.7),(2.45,1.62,.12,.72),(-2.5,.75,.1,.75),(2.75,.55,.1,.7),(-1.75,2.7,.55,.75),(2.5,2.9,.5,.8),(-.05,3.5,.95,.6),(.62,3.32,.72,.42),(.30,3.38,.74,.38)]);imprastie('ferigi',fe,F[:,:3],rotz(len(F),rng,.18),F[:,3])
P=cp(420,-9,9,2.6,17);pe('ferigi2',fe,P,rng.uniform(.6,1.3,len(P)),.15)
ib=ton(aduce('grass_medium_01',lambda o:'geonodes' not in o and o.endswith('LOD0') and any(k in o for k in('mid','small','tall')),'ib'),1.05,1.3,nuanta=.51)
P=cp(30000,-9,9,-.8,17);P=P[(fbm(P[:,0]/.8,P[:,1]/.8,3,13)>.0)&((np.abs(P[:,0])>1.9)|(P[:,1]>2.6))];pe('iarba',ib,P,rng.uniform(.5,1.1,len(P)),.15)
for nm,f,n,k in(('celandine_01','LOD0',500,.7),('periwinkle_plant','LOD0',260,.65),('shrub_04','LOD0',260,.8)):
    c_=aduce(nm,lambda o,f=f:o.endswith(f) and 'geonodes' not in o);P=cp(n,-4,4,-.4,8);pe(nm,c_,P,rng.uniform(.6,1.1,len(P))*k,.15)
m0=ton(aduce('fir_sapling_medium',lambda o:o in[f'fir_sapling_medium_{k}_LOD0' for k in'abc'],'m0'),1.05,1.5)
P=np.array([(-4.2,8.5),(4.6,9),(-7.5,10),(7.2,11),(-1.6,13),(2.6,12.5),(-10,13),(10.5,14),(.6,17),(-5.2,15.5),(5.8,16.5),(-12,17),(12.5,18),(-2.8,20),(3.4,21),(-8,21),(8.6,22),(0,24.5),(-5,25),(6,25.5)]);pe('brazi',m0,P,rng.uniform(.5,1.15,len(P)),.03)
f0=aduce('fir_tree_01',lambda o:o in('fir_tree_01_a_LOD1','fir_tree_01_b_LOD1'),'f0');P=np.array([(-3.2,10.8),(3.6,13.8),(-6.2,18),(6.6,20),(1.2,22),(-9.5,16),(9.2,17)]);pe('brazi2',f0,P,rng.uniform(.7,1.,len(P)),.02,.1)
# --- apa liniștită a ochiului
faza=float(A.get('t',0));CAD=(.22,1.72)
def matapa(nume,rug=.0,cul=(.97,.995,.985,1)):
    w=Mat(nume);g=w.nod('ShaderNodeBsdfGlass',{'Color':cul,'IOR':1.333,'Roughness':rug});tr=w.nod('ShaderNodeBsdfTransparent',{'Color':(.93,.985,.97,1)});lp=w.nod('ShaderNodeLightPath');ms=w.nod('ShaderNodeMixShader');w.L.new(lp.outputs['Is Shadow Ray'],ms.inputs[0]);w.L.new(g.outputs[0],ms.inputs[1]);w.L.new(tr.outputs[0],ms.inputs[2]);return w,ms
w,ms=matapa('ochi',cul=(.80,.965,.93,1));df=w.nod('ShaderNodeBsdfPrincipled',{'Base Color':(.93,.96,.97,1),'Roughness':.5});m2=w.nod('ShaderNodeMixShader');w.L.new(w.attr('spuma').outputs['Fac'],m2.inputs[0]);w.L.new(ms.outputs[0],m2.inputs[1]);w.L.new(df.outputs[0],m2.inputs[2]);w.L.new(m2.outputs[0],w.out.inputs[0])
xo=np.linspace(-2.6,2.8,1300);yo=np.linspace(-1.5,2.3,1000);XO,YO=np.meshgrid(xo,yo);_i=np.load(f'{R}/impact.npz');_H=_i['H'];_e=_i['ex']
for _ in range(3):_H=(_H+np.roll(_H,1,0)+np.roll(_H,-1,0)+np.roll(_H,1,1)+np.roll(_H,-1,1))/5
def _b(M,x,y):
    a=np.clip((x-_e[0])/.02-.5,0,93.99);b=np.clip((y-_e[2])/.02-.5,0,68.99);i=a.astype(int);j=b.astype(int);u=a-i;w=b-j;return ((M[i,j]*(1-u)+M[i+1,j]*u)*(1-w)+(M[i,j+1]*(1-u)+M[i+1,j+1]*u)*w)*(x>_e[0])*(x<_e[1])*(y>_e[2])
LOV=np.clip(_b(_H,XO,YO)/6,0,1.2);LOVL=LOV.copy()
for _ in range(60):LOVL=(LOVL+np.roll(LOVL,2,0)+np.roll(LOVL,-2,0)+np.roll(LOVL,2,1)+np.roll(LOVL,-2,1))/5
CENTRE=[(np.float64(0.45), np.float64(2.57), np.float64(0.6422651933701657)), (np.float64(0.51), np.float64(1.85), np.float64(0.813129671758206)), (np.float64(0.67), np.float64(2.33), np.float64(0.6239844003899903)), (np.float64(0.83), np.float64(1.63), 1.0)]
def ochi(faza):
    z=0*XO
    for q,(cx_,cy_,ta) in enumerate(CENTRE):
        RO=np.hypot(XO-cx_,YO-cy_)
        for k,(l,v,am) in enumerate(((.055,5,.0020),(.09,4,.0026),(.15,3,.0028),(.24,2,.0026))):
            fl=RO+.6*l*fbm(np.arctan2(YO-cy_,XO-cx_)*2.2,RO/.5,2,k+q*5);z=z+ta*am*np.sin(2*np.pi*(fl/l-v*faza)+k+q*2.1)*np.exp(-RO/(.30+3.0*l))
    def fz(f):
        r=0;t2=0
        for j in(0,.5):p=(faza+j)%1;ww=1-abs(2*p-1);r=r+ww*f(j*31+p*.35);t2+=ww*ww
        return r/np.sqrt(t2)
    z=z*(1-.0*LOV)+fz(lambda d:fbm(XO/.16+d,YO/.16-d,3,60))*(.0012+.016*np.clip(LOVL,0,1))
    sp=np.clip(lin(.05,.45,1.5*fz(lambda d:fbm(XO/.022+d*4,YO/.022-d,5,64))+.42*np.clip(LOV,0,1)+.55*np.clip(LOVL,0,.7)-.42),0,1)
    return z,sp*.62*lin(.03,.16,LOVL)
zo,sp=ochi(faza);retea('ochi',np.stack([XO,YO,zo],-1).reshape(-1,3),grila(*XO.shape),dict(spuma=sp.ravel()),mat=w.m)
# --- cădere: din simulare, dacă există
import glob
if A.get('sim'):
    n=int(A['sim']);d=np.load(f'{R}/{A.get("dir","sim")}/m{n:04d}.npz');w2,ms2=matapa('fir');al=w2.nod('ShaderNodeBsdfTranslucent',{'Color':(.93,.97,1,1)});ma=w2.nod('ShaderNodeMixShader',{0:.045});w2.L.new(ms2.outputs[0],ma.inputs[1]);w2.L.new(al.outputs[0],ma.inputs[2]);w2.L.new(ma.outputs[0],w2.out.inputs[0]);retea('fir',d['v'],d['f'][d['v'][d['f'][:,0],1]<3.0],mat=w2.m)
if A.get('export'):
    V=[];Fc=[];k=0
    for o in OB[:8]+OB[15:19]: v,t=varfuri(o);V.append(v);Fc.append(t+k);k+=len(v)
    np.savez(f'{R}/sim_col.npz',v=np.concatenate(V),f=np.concatenate(Fc),X=X[:1000:2,240:1340:2],Y=Y[:1000:2,240:1340:2],Z=Z[:1000:2,240:1340:2]);print('EXPORT');sys.exit()
cer(A.get('hdr','kloofendal_48d_partly_cloudy_puresky'),0,float(A.get('cer',1)))
c=camera((float(A.get('cx',-.15)),float(A.get('cy',-1.75)),float(A.get('cz',.62))),(float(A.get('tx',.10)),2.2,float(A.get('tz',.38))),float(A.get('mm',34)));c.data.dof.use_dof=True;c.data.dof.focus_distance=3.75;c.data.dof.aperture_fstop=float(A.get('f',2.2));s.cycles.max_bounces=12
for o in bpy.data.objects:
    if o.type=='MESH': n_=o.name;o.pass_index=1 if n_ in('ochi','fir') else 2 if any(k in n_ for k in('grass','fir_','fern','shrub','celand','dandel','periw')) else 0
s.view_layers[0].use_pass_object_index=True;s.world.node_tree.nodes['Mapping'].inputs['Rotation'].default_value=(0,0,math.radians(float(A.get('rot','200'))))
print('PREGATIT',round(time.time()-T0),'s');C0,C1=(int(q) for q in A.get('cadre','0-0').split('-'))
if A.get('bord'):s.render.use_border=True;s.render.use_crop_to_border=True;s.render.border_min_x,s.render.border_max_x,s.render.border_min_y,s.render.border_max_y=(float(q) for q in A['bord'].split(','))
for k_ in range(C0,C1+1):
    if C1:
        zo,sp=ochi((k_%96)/96);OC=bpy.data.objects['ochi'];OC.data.vertices.foreach_set('co',np.stack([XO,YO,zo],-1).astype(np.float32).ravel());OC.data.attributes['spuma'].data.foreach_set('value',sp.astype(np.float32).ravel());OC.data.update()
        old=bpy.data.objects['fir'];om=old.data;bpy.data.objects.remove(old);bpy.data.meshes.remove(om);d=np.load(f'{R}/sim/m{int(A["sim"])+k_:04d}.npz');retea('fir',d['v'],d['f'][d['v'][d['f'][:,0],1]<3.0],mat=w2.m).pass_index=1
    iesire(f'{R}/iesire/{A.get("nume")}{"" if C1==0 else f"_{k_:03d}"}.exr',W,Hp,SPP,60);bpy.ops.render.render(write_still=True);print('cadru',k_,round(time.time()-T0),flush=True)
print('GATA',round(time.time()-T0),'s')
