"""Lac de munte dimineața: vârfurile se oglindesc în apa liniștită."""
import sys,os; sys.path.insert(0,'scripturi'); from baza import *
import time; T0=time.time()
A=dict(a.split('=') for a in sys.argv[sys.argv.index('--')+1:]); W=int(A.get('w',960));Hp=int(A.get('h',480));SPP=int(A.get('spp',64))
s=goala(); rng=np.random.default_rng(23)
DEM,PX,PY,AZ={'1':('fagaras',559.,734.8,2.949),'2':('fagaras',349.8,1218.7,.563),'17':('tatra',694.9,587.8,2.958),'18':('tatra',734.5,1029.3,1.169),'20':('tatra',767.4,486.4,3.722),'0':('fagaras',514.6,672.1,2.117),'22':('tatra',743.8,1071.1,5.656),'4':('fagaras',1119.,523.2,2.882)}[A.get('loc','18')]
D=np.load(f'{R}/ph/dem_{DEM}.npz');DH=D['H'].astype(float);PAS=float(D['pas']);EX=float(A.get('ex',1.2));LUNG=float(A.get('lung',420))
def dem(x,y):
    a=np.clip(PX+(y*np.sin(AZ)+x*np.cos(AZ))/PAS,1,1533);b=np.clip(PY+(-y*np.cos(AZ)+x*np.sin(AZ))/PAS,1,1533)
    # bicubic (Catmull-Rom), ca să nu se vadă fațetele de 13 m
    i=np.floor(a).astype(int);j=np.floor(b).astype(int);u=a-i;v=b-j
    c=lambda t:(-.5*t**3+t*t-.5*t,1.5*t**3-2.5*t*t+1,-1.5*t**3+2*t*t+.5*t,.5*t**3-.5*t*t); cu,cv=c(u),c(v)
    return sum(cv[n]*sum(cu[m]*DH[j+n-1,i+m-1] for m in range(4)) for n in range(4))
Z0=dem(np.zeros(1),np.zeros(1))[0]

def tarm(x,y): # >0 apă; malul apropiat jos-dreapta, cel îndepărtat la LUNG metri
    a=np.arctan2(x,np.maximum(y+1,.01));r=np.hypot(x,y+1)
    dep=LUNG*(1-.30*np.abs(np.sin(a*1.7+.4)))+40*fbm(a*4,a*0,3,3); ap=3.2+1.1*np.sin(a*3+1)+np.where(a>0,9*np.clip(a,0,1)**1.5,3.5*np.clip(-a,0,1)**2)+.9*fbm(x/1.6,y/1.6,3,4)
    return np.minimum(r-ap,(dep-r))
def teren(x,y):
    r=np.hypot(x,y);q=tarm(x,y);b=np.where(q>0,-.06-.05*np.clip(q,0,3)-.30*np.clip(q-3,0,30),0)+.0
    b=b+lin(.4,-.4,q)*.10+np.clip(-q,0,14)*.07+(.09*fbm(x/1.7,y/1.7,4,1)+.04*fbm(x/.4,y/.4,3,2))*(r<60)*lin(3,-.5,q)
    zd=(dem(x,y)-Z0)*EX+1.5; zd=zd+lin(200,1500,r)*(70*creste(x/900+.15*fbm(x/300,y/300,3,81),y/900,8,20,.55)-35)*np.clip(r/1500,0,1)+lin(1500,3000,r)*16*creste(x/130,y/130,5,23,.6)+4*fbm(x/60,y/60,4,22)
    f=lin(0,260,-q)*(r>60); z=np.where(q>0,b,b*(1-f)+np.maximum(zd,.5+.05*np.clip(-q,0,400))*f); return z
CAM=(0,0,1.45)
ra=np.concatenate([np.geomspace(.8,1000,1200,endpoint=False),np.geomspace(1000,7000,1500,endpoint=False),np.geomspace(7000,11500,100)]);aa=np.radians(np.linspace(-52,68,1900)); X=ra[:,None]*np.sin(aa)[None];Y=ra[:,None]*np.cos(aa)[None]-1.;Z=teren(X,Y);r=np.hypot(X,Y)
gy=np.gradient(Z,axis=0)/np.maximum(np.gradient(r,axis=0),1e-6); tang=np.gradient(Z,axis=1)/np.maximum(np.hypot(np.gradient(X,axis=1),np.gradient(Y,axis=1)),1e-6); pan=np.hypot(gy,tang)
alt=Z/EX+Z0
ud=lin(-.9,-.1,tarm(X,Y)+.5*fbm(X/.8,Y/.8,3,31))*(r<LUNG*1.4)
stanca=np.clip(lin(.62,1.30,pan+.5*fbm(X/110,Y/110,5,40)+.30*fbm(X/16,Y/16,4,46)+.5*lin(1700,2250,alt)-.12),0,1)*lin(150,500,r)
conc=np.zeros_like(Z); conc[8:-8,8:-8]=(Z[16:,8:-8]+Z[:-16,8:-8]+Z[8:-8,16:]+Z[8:-8,:-16])/4-Z[8:-8,8:-8]
zap=lin(.3,.5,.03*np.clip(conc,-10,20)+fbm(X/170,Y/170,5,42)+.55*lin(2000,2350,alt)-.5*lin(.7,1.1,pan))*lin(1950,2150,alt)
pad=lin(-.12,.22,fbm(X/260,Y/260,5,50)+.45*lin(1330,1150,alt)-.75*lin(1560,1780,alt)-.6*lin(.95,1.3,pan)+.22)*lin(120,330,r)
# ---- material teren
m=Mat('teren'); co=m.nod('ShaderNodeNewGeometry').outputs['Position']; a=lambda n:m.attr(n).outputs['Fac']
dist=a('dist')
iarba=m.mix(m.rampa(dist,20,160),m.mix(.5,m.img('leafy_grass_Diffuse',co,.45),(.09,.15,.03)),m.mix(.7,m.img('aerial_grass_rock_Diffuse',co,.022),(.12,.19,.035)))
iarba=m.mix(m.rampa(dist,500,2500),iarba,m.mix(m.nod('ShaderNodeTexNoise',{'Vector':co,'Scale':.006,'Detail':8}).outputs[0],(.085,.15,.03),(.17,.235,.06)));iarba=m.mix(m.mate('MULTIPLY',m.rampa(dist,300,900),.45),iarba,m.mix(.5,m.img('aerial_grass_rock_Diffuse',co,.031),(.10,.15,.04)))
st=m.mix(m.rampa(dist,300,1800),m.img('rock_face_03_Diffuse',co,.05),m.mix(.5,m.img('cliff_side_Diffuse',co,.004),m.img('aerial_rocks_02_Diffuse',co,.0021)))
st=m.mix(m.rampa(m.nod('ShaderNodeTexNoise',{'Vector':co,'Scale':.011,'Detail':9,'Roughness':.62}).outputs[0],.35,.65),m.mix(.45,st,(.15,.15,.15)),m.mix(.4,st,(.345,.345,.34)))
c=m.mix(a('padure'),iarba,(.028,.046,.018)); c=m.mix(a('stanca'),c,st); c=m.mix(a('zapada'),c,(.82,.86,.9))
piet=m.mix(.25,m.img('ganges_river_pebbles_Diffuse',co,.55),m.img('river_small_rocks_Diffuse',co,.4)); piet=m.mix(a('sub'),piet,m.mix(.5,piet,(.10,.115,.075)))
piet=m.mix(a('adanc'),piet,(.006,.030,.034)); c=m.mix(a('ud'),c,piet)
h=m.mix(a('ud'),m.mix(a('stanca'),m.img('leafy_grass_Displacement',co,.45,False),m.img('cliff_side_Displacement',co,.004,False)),m.img('ganges_river_pebbles_Displacement',co,.55,False))
bd=m.nod('ShaderNodeBump',{'Height':h,'Strength':1.0,'Distance':m.mate('ADD',.05,m.mate('MULTIPLY',a('stanca'),5.0))})
ro=m.mate('SUBTRACT',.9,m.mate('MULTIPLY',a('ud'),.55)); b=m.nod('ShaderNodeBsdfPrincipled',{'Base Color':c,'Roughness':ro,'Normal':bd.outputs[0]}); m.L.new(b.outputs[0],m.out.inputs[0])
sub=lin(.02,-.5,Z)*(ud>0)
retea('teren',np.stack([X,Y,Z],-1).reshape(-1,3),grila(*X.shape),dict(dist=r.ravel(),ud=ud.ravel(),stanca=stanca.ravel(),zapada=zap.ravel(),padure=pad.ravel(),sub=sub.ravel(),adanc=lin(-.15,-2.6,Z).ravel()*(ud>0).ravel()),mat=m.m)
# ---- apa: oglindă, cu unde foarte mici
w=Mat('apa');g=w.nod('ShaderNodeBsdfGlass',{'Color':(.80,.94,.92,1),'IOR':1.333,'Roughness':0.});tr=w.nod('ShaderNodeBsdfTransparent',{'Color':(.72,.9,.88,1)});lp=w.nod('ShaderNodeLightPath');ms=w.nod('ShaderNodeMixShader');w.L.new(lp.outputs['Is Shadow Ray'],ms.inputs[0]);w.L.new(g.outputs[0],ms.inputs[1]);w.L.new(tr.outputs[0],ms.inputs[2]);w.L.new(ms.outputs[0],w.out.inputs[0])
pos=w.nod('ShaderNodeNewGeometry').outputs['Position'];mp=w.nod('ShaderNodeMapping',{'Vector':pos,'Scale':(1,2.2,1)});n1=w.nod('ShaderNodeTexNoise',{'Vector':mp.outputs[0],'Scale':.9,'Detail':3});bu=w.nod('ShaderNodeBump',{'Height':n1.outputs[0],'Strength':float(A.get('val',.035)),'Distance':.25});w.L.new(bu.outputs[0],g.inputs['Normal'])
rw=np.geomspace(1,LUNG*1.35,300);aw=np.radians(np.linspace(-54,70,220));XW=rw[:,None]*np.sin(aw)[None];YW=rw[:,None]*np.cos(aw)[None]-1;retea('apa',np.stack([XW,YW,0*XW],-1).reshape(-1,3),grila(*XW.shape),mat=w.m)
# ---- pietre la mal
ms1=aduce('rock_moss_set_01',lambda o:'rock0' in o); ms2=aduce('rock_moss_set_02',lambda o:'rock' in o and o[-2:].isdigit());ton(ms1,.6,.95,muschi=.3);ton(ms2,.6,.95,muschi=.25)
def pune(nume,col,P,sc,inc=.12,idx=None,af=.3):
    P=np.asarray(P,float);sc=np.asarray(sc,float);z=teren(P[:,0],P[:,1]);return imprastie(nume,col,np.stack([P[:,0],P[:,1],z-af*sc*.8],1),rotz(len(P),rng,inc),sc,idx)
B=np.array([(-1.9,4.4,.40),(-2.9,5.6,.55),(-.9,5.6,.26),(2.6,6.2,.6),(3.9,8.2,.8),(1.5,5.4,.3),(-4.4,8,.7),(5.8,11,.8),(.6,7.2,.22),(-3.4,9.6,.4),(4.3,12.5,.5)]);pune('mari',ms1,B[:,:2],B[:,2],af=.35)
def camp(n,y0,y1,unghi=60): rr=y0*(y1/y0)**rng.uniform(0,1,n);aa=np.radians(rng.uniform(-unghi,unghi,n));return np.stack([rr*np.sin(aa),rr*np.cos(aa)-1],1)
P=camp(900,1.6,24);P=P[np.abs(tarm(P[:,0],P[:,1]))<1.4];pune('mici',ms2,P,rng.uniform(.06,.32,len(P)))
pie=bpy.data.collections.new('pie')
for a_,k in(('stone_01','stone_01_LOD1'),('rock_07','rock_07_LOD1'),('rock_09','rock_09_LOD1')):
    for o in list(aduce(a_,lambda o,k=k:o==k).objects):pie.objects.link(o)
ton(pie,.35,.95,spre=(.19,.17,.13),cat=.3);P=camp(16000,1.3,22);q=tarm(P[:,0],P[:,1]);P=P[(q>-1.1)&(q<5)];pune('pietris',pie,P,rng.lognormal(-.9,.5,len(P)),.3,af=.01)
P=np.stack([rng.uniform(-300,300,700),rng.uniform(60,LUNG*1.2,700)],1);P=P[np.abs(tarm(P[:,0],P[:,1])+1.5)<4];pune('maldep',ms1,P,rng.uniform(.6,2.2,len(P)))
ib=aduce('grass_medium_01',lambda o:'geonodes' not in o and o.endswith('LOD1') and any(k in o for k in('large','mid','tall')),'ib');ton(ib,1.12,1.45,nuanta=.515)
P=camp(120000,1.4,90,50);P=P[tarm(P[:,0],P[:,1])<-.55+.5*perlin(P[:,0]/.6,P[:,1]/.6,9)];pune('iarba',ib,P,rng.uniform(.7,1.6,len(P)),.1,af=0)
for nm,f,n,dep,k in(('dandelion_01','LOD1',900,30,1.4),('celandine_01','LOD0',1200,24,1.3),('shrub_04','LOD0',700,30,1.3)):
    c_=aduce(nm,lambda o,f=f:o.endswith(f) and 'geonodes' not in o);P=camp(n,1.8,dep);P=P[tarm(P[:,0],P[:,1])<-.7];pune(nm,c_,P,rng.uniform(.8,1.3,len(P))*k,.1,af=0)
# ---- brazi
m0=ton(aduce('fir_sapling_medium',lambda o:o in[f'fir_sapling_medium_{k}_LOD0' for k in'abc'],'m0'),1.05,1.45);m1=ton(aduce('fir_sapling_medium',lambda o:o in[f'fir_sapling_medium_{k}_LOD1' for k in'abc'],'m1'),1.05,1.45);f2=ton(aduce('fir_tree_01',lambda o:o in('fir_tree_01_a_LOD2','fir_tree_01_b_LOD2'),'f2'),1.05,1.45)
P=np.array([(17,20),(21,26),(15.5,29),(26,31),(-19,24),(-24,30)]);P=P[tarm(P[:,0],P[:,1])<-1.];pune('b0',m0,P,rng.uniform(1.,1.6,len(P)),.02,af=.02)
n=490000;rr=np.sqrt(rng.uniform((LUNG*.55)**2,5200**2,n));aa=np.radians(rng.uniform(-47,64,n));x=rr*np.sin(aa);y=rr*np.cos(aa);n2=9000;rr2=rng.uniform(LUNG*.6,LUNG*1.7,n2);a2=np.radians(rng.uniform(-47,64,n2));x=np.append(x,rr2*np.sin(a2));y=np.append(y,rr2*np.cos(a2))
z=teren(x,y);e=4.;sl=np.hypot(teren(x+e,y)-z,teren(x,y+e)-z)/e;al=z/EX+Z0
pp=lin(-.12,.22,fbm(x/260,y/260,5,50)+.45*lin(1330,1150,al)-.75*lin(1560,1780,al)-.6*lin(.95,1.3,sl)+.22);pp[n:]=np.maximum(pp[n:],.85);k=(rng.uniform(0,1,len(x))<pp)&(tarm(x,y)<-3);x,y,z,al=x[k],y[k],z[k],al[k]
sc=rng.uniform(.7,1.4,len(x))*(1-.45*lin(1450,1750,al));t=np.arange(len(x))%2==0
imprastie('b2',f2,np.stack([x,y,z-.3],1)[t],rotz(t.sum(),rng,.02),sc[t]);imprastie('b3',m1,np.stack([x,y,z-.3],1)[~t],rotz((~t).sum(),rng,.02),sc[~t]*1.7)
# jnepeni pe pantele alpine: dau scara muntelui
nj=260000;rr=np.sqrt(rng.uniform(350**2,3600**2,nj));aa=np.radians(rng.uniform(-47,64,nj));xj=rr*np.sin(aa);yj=rr*np.cos(aa);zj=teren(xj,yj);sj=np.hypot(teren(xj+4,yj)-zj,teren(xj,yj+4)-zj)/4;aj=zj/EX+Z0
kj=(rng.random(nj)<.55*lin(-.05,.3,fbm(xj/70,yj/70,4,71)+.35*fbm(xj/300,yj/300,2,72))*lin(1.35,.8,sj)*lin(2050,1750,aj)*lin(1350,1500,aj))&(tarm(xj,yj)<-3);xj,yj,zj=xj[kj],yj[kj],zj[kj]
imprastie('jnep',m1,np.stack([xj,yj,zj-.25],1),rotz(len(xj),rng,.1),rng.uniform(.18,.5,len(xj)));print('jnepeni',len(xj))
cer(A.get('hdr','qwantani_morning_puresky'),math.radians(float(A.get('rot',180))),float(A.get('cer',1)))
camera(CAM,(float(A.get('tx',0)),20,CAM[2]+float(A.get('sus',1.9))),float(A.get('mm',27)))
for o in bpy.data.objects:
    if o.type=='MESH': n_=o.name;o.pass_index=1 if n_=='apa' else 2 if any(k in n_ for k in('grass','fir_','fern','shrub','celand','dandel','periw')) else 0
s.view_layers[0].use_pass_object_index=True
print('PREGATIT',round(time.time()-T0),'s, brazi',len(x));iesire(f'{R}/iesire/{A.get("nume")}.exr',W,Hp,SPP);bpy.ops.render.render(write_still=True);print('GATA',round(time.time()-T0),'s')
