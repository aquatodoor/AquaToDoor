import sys,os; sys.path.insert(0,'scripturi'); from baza import *
import time; T0=time.time()
A=dict(a.split('=') for a in sys.argv[sys.argv.index('--')+1:]); W=int(A.get('w',960));Hp=int(A.get('h',480));SPP=int(A.get('spp',64))
s=goala(); rng=np.random.default_rng(11)
D=np.load(f'{R}/ph/dem_tatra.npz');DH=D['H'].astype(float);PAS=float(D['pas']);PX,PY,AZ=767.4,486.4,3.722; EX=1.12
def dem(x,y):
    a=np.clip(PX+(y*np.sin(AZ)+x*np.cos(AZ))/PAS,1,1533);b=np.clip(PY+(-y*np.cos(AZ)+x*np.sin(AZ))/PAS,1,1533)
    # bicubic (Catmull-Rom), ca să nu se vadă fațetele de 13 m
    i=np.floor(a).astype(int);j=np.floor(b).astype(int);u=a-i;v=b-j
    c=lambda t:(-.5*t**3+t*t-.5*t,1.5*t**3-2.5*t*t+1,-1.5*t**3+2*t*t+.5*t,.5*t**3-.5*t*t); cu,cv=c(u),c(v)
    return sum(cv[n]*sum(cu[m]*DH[j+n-1,i+m-1] for m in range(4)) for n in range(4))
Z0=dem(np.zeros(1),np.zeros(1))[0]
ax=lambda y: 1.1*np.sin(y/7.5+.6)+2.6*np.sin(y/23+2.2)+.5*np.sin(y/3.7)-.055*y -2.6*np.sin(2.2)-1.1*np.sin(.6)+.2
lat=lambda y: 2.1+.55*np.sin(y/5.1+1)+.35*np.sin(y/2.3)+.012*np.clip(y,0,80)
def nivel(y): # apa: pantă mică și praguri scurte
    k=.012*y
    for p,h in((9.5,.13),(16,.17),(24,.2),(35,.25),(50,.3)): k=k+h*lin(p-.5,p+.6,y)
    return k
def teren(x,y,fin=True):
    d=np.abs(x-ax(y)); L=lat(y)+.35*fbm(x/1.3,y/1.3,3,5)*fin; w=nivel(y); r=np.hypot(x,y)
    alb=-.42*lin(L,L*.25,d)+.05*fbm(x/.5,y/.5,3,8)*fin
    mal=.62*lin(L-.1,L+1.5,d)+.55*lin(L+1,L+11,d)+.035*np.clip(d-L,0,60)
    gr=(.16*fbm(x/2.7,y/2.7,4,1)+.45*fbm(x/11,y/11,3,2))*lin(L,L+3,d)
    ap=w+alb+mal+gr
    zd=(dem(x,y)-Z0)*EX+ .6
    n=lin(200,1500,r); g=np.clip(r/1500,0,1)
    zd=zd+n*(70*creste(x/900+.15*fbm(x/300,y/300,3,81),y/900,8,20,.55)-35)+lin(1500,3000,r)*16*creste(x/130,y/130,5,23,.6)+lin(60,400,r)*5*fbm(x/60,y/60,4,22)
    f=lin(45,230,r); return ap*(1-f)+zd*f
# plasă în coordonate polare față de cameră: aceeași finețe pe ecran la orice distanță
def polar(nr,na,r0,r1,a0,a1):
    r=np.geomspace(r0,r1,nr);a=np.radians(np.linspace(a0,a1,na)); return r[:,None]*np.sin(a)[None],r[:,None]*np.cos(a)[None]-1.0
CAM=(0,0,float(nivel(0))+1.55)
ra=np.concatenate([np.geomspace(.8,900,1100,endpoint=False),np.geomspace(900,6500,1500,endpoint=False),np.geomspace(6500,11000,100)]);aa=np.radians(np.linspace(-52,52,1700)); X=ra[:,None]*np.sin(aa)[None];Y=ra[:,None]*np.cos(aa)[None]-1.;Z=teren(X,Y); 
r=np.hypot(X,Y); 
gy=np.gradient(Z,axis=0)/np.maximum(np.gradient(r,axis=0),1e-6); tang=np.gradient(Z,axis=1)/np.maximum(np.hypot(np.gradient(X,axis=1),np.gradient(Y,axis=1)),1e-6); pan=np.hypot(gy,tang)
alt=Z/EX+Z0; dd=np.abs(X-ax(Y)); LL=lat(Y)
ud=lin(LL+.45,LL-.1,dd+.25*fbm(X/.8,Y/.8,3,31))*(r<120)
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
c=m.mix(a('ud'),c,piet)
h=m.mix(a('ud'),m.mix(a('stanca'),m.img('leafy_grass_Displacement',co,.45,False),m.img('cliff_side_Displacement',co,.004,False)),m.img('ganges_river_pebbles_Displacement',co,.55,False))
bd=m.nod('ShaderNodeBump',{'Height':h,'Strength':1.0,'Distance':m.mate('ADD',.05,m.mate('MULTIPLY',a('stanca'),5.0))})
ro=m.mate('SUBTRACT',.9,m.mate('MULTIPLY',a('ud'),.55)); b=m.nod('ShaderNodeBsdfPrincipled',{'Base Color':c,'Roughness':ro,'Normal':bd.outputs[0]}); m.L.new(b.outputs[0],m.out.inputs[0])
sub=lin(.03,-.12,Z-nivel(Y))*(r<120)
retea('teren',np.stack([X,Y,Z],-1).reshape(-1,3),grila(*X.shape),dict(dist=r.ravel(),ud=ud.ravel(),stanca=stanca.ravel(),zapada=zap.ravel(),padure=pad.ravel(),sub=sub.ravel()),mat=m.m)
# ---- apa
faza=float(A.get('t',0.)) # 0..1
Xa,Ya=polar(1100,900,.8,75,-52,52); da=np.abs(Xa-ax(Ya)); La=lat(Ya); ok=da<La+1.4
def curs(x,y): return y+.0*x,(x-ax(y))/lat(y)
S_,N_=curs(Xa,Ya); praguri=(9.5,16,24,35,50)
rap=sum(np.exp(-((Ya-p+.1-.5*fbm(Xa/1.2,np.full_like(Xa,p),2,3))/(.55+.02*p))**2) for p in praguri)
aval=sum(np.where(Ya<p+.3,np.exp(-np.clip(p-Ya,0,9)/(1.5+.03*p)),0) for p in praguri)
def miscat(f,viteza,cic=1):
    # două faze decalate, amestecate: curge continuu și se închide în buclă
    r_=0;t2=0
    for k in(0,.5):
        p=(faza*cic+k)%1;w=1-abs(2*p-1); r_=r_+w*f(Ya+viteza*(p-.5),k*37);t2+=w*w
    return r_/np.sqrt(t2)
def stare():
    unde=miscat(lambda y,d:fbm(Xa/.55+d,y/.32,4,60),1.2)
    Za=nivel(Ya)+.02+unde*(.010+.035*np.clip(rap+.45*aval,0,1))+.02*fbm(Xa/1.1,Ya/.9,3,61)*np.clip(aval+.3,0,1)
    sp=miscat(lambda y,d:fbm(Xa/.16+d,y/.5,5,70),1.2); return Za,np.clip(lin(.02,.42,sp*1.25+.5*rap+.34*aval-.46+.12*lin(.5,1,np.abs(N_))),0,1)
Za,spuma=stare()
w=Mat('apa'); g=w.nod('ShaderNodeBsdfGlass',{'Color':(.93,.985,.975,1),'IOR':1.333,'Roughness':.015}); tr=w.nod('ShaderNodeBsdfTransparent',{'Color':(.86,.95,.93,1)}); lp=w.nod('ShaderNodeLightPath')
pos=w.nod('ShaderNodeNewGeometry').outputs['Position']; FZ=[]
for j in(0,1):
    mp=w.nod('ShaderNodeMapping',{'Vector':pos,'Scale':(5,3.2,5),'Location':(j*7.3,0,0)}); nz=w.nod('ShaderNodeTexNoise',{'Vector':mp.outputs[0],'Scale':1.6,'Detail':4,'Roughness':.55}); FZ.append((mp,nz.outputs[0]))
gm=w.nod('ShaderNodeMix',{0:.5,2:FZ[0][1],3:FZ[1][1]})
def fazabump():
    for j in(0,1): FZ[j][0].inputs['Location'].default_value=(j*7.3,1.2*3.2*((faza+j*.5)%1-.5),0)
    gm.inputs[0].default_value=1-abs(2*((faza+.5)%1)-1)
fazabump(); bu=w.nod('ShaderNodeBump',{'Height':gm.outputs[0],'Strength':.35,'Distance':.05}); w.L.new(bu.outputs[0],g.inputs['Normal'])
ms=w.nod('ShaderNodeMixShader'); w.L.new(lp.outputs['Is Shadow Ray'],ms.inputs[0]);w.L.new(g.outputs[0],ms.inputs[1]);w.L.new(tr.outputs[0],ms.inputs[2])
df=w.nod('ShaderNodeBsdfPrincipled',{'Base Color':(.9,.94,.96,1),'Roughness':.6,'Subsurface Weight':0.}); m2=w.nod('ShaderNodeMixShader'); w.L.new(w.mate('MULTIPLY',w.attr('spuma').outputs['Fac'],.92),m2.inputs[0]);w.L.new(ms.outputs[0],m2.inputs[1]);w.L.new(df.outputs[0],m2.inputs[2]);w.L.new(m2.outputs[0],w.out.inputs[0])
APA=retea('apa',np.stack([Xa,Ya,Za],-1).reshape(-1,3),grila(*Xa.shape,ok.ravel()),dict(spuma=spuma.ravel()),mat=w.m)
# ---- pietre
ms1=aduce('rock_moss_set_01',lambda o:'rock0' in o); ms2=aduce('rock_moss_set_02',lambda o:'rock' in o and o[-2:].isdigit()); ton(ms1,.5,.95,muschi=.42);ton(ms2,.5,.95,muschi=.38)
def pune(nume,col,P,sc,inc=.12,idx=None,af=.3):
    P=np.asarray(P,float); z=teren(P[:,0],P[:,1]); sc=np.asarray(sc,float); return imprastie(nume,col,np.stack([P[:,0],P[:,1],z-af*sc*.8],1),rotz(len(P),rng,inc),sc,idx)
mari=np.array([(-2.35,4.6,.62),(2.5,5.6,.7),(-3.1,8.3,.8),(1.0,9.8,.42),(-1.1,10.2,.36),(3.2,10.6,.75),(-.6,16.4,.5),(-3.9,13.5,.9),(1.9,16.1,.55),(3.9,19,.9),(-2.4,24,.7),(-4.6,20,.8)])
mari[:,0]+=ax(mari[:,1]); pune('mari',ms1,mari[:,:2],mari[:,2])
def malpct(n,y0,y1,d0,d1):
    y=y0*(y1/y0)**rng.uniform(0,1,n); return np.stack([ax(y)+rng.choice([-1,1],n)*(lat(y)+rng.uniform(d0,d1,n)),y],1)
P=malpct(150,2.5,70,-.7,.7); pune('mici',ms2,P,rng.uniform(.14,.5,150)*(1+P[:,1]/60))
P=malpct(50,12,90,.2,2.5); pune('medii',ms1,P,rng.uniform(.25,.75,50)*(1+P[:,1]/80))
pie=bpy.data.collections.new('pie')
for a_,k in(('stone_01','stone_01_LOD1'),('rock_07','rock_07_LOD2'),('rock_09','rock_09_LOD2')):
    for o in list(aduce(a_,lambda o,k=k:o==k).objects): pie.objects.link(o)
ton(pie,.2,.85,spre=(.17,.15,.12),cat=.35)
y=1.2*(26/1.2)**rng.uniform(0,1,5200);x=ax(y)+rng.normal(0,.62,5200)*lat(y)*1.05;P=np.stack([x,y],1); pune('pietris',pie,P,rng.lognormal(.0,.45,5200)*(1+y/25),.3,af=.02)
# ---- iarbă, flori, ferigi
ib=aduce('grass_medium_01',lambda o:'geonodes' not in o and o.endswith('LOD1') and any(k in o for k in('large','mid','tall')),'ib'); [ton(c_,1.05,1.5,nuanta=.505) for c_ in ()]; ton(ib,1.12,1.45,nuanta=.515)
def camp(n,y0,y1,unghi=44):
    rr=y0*(y1/y0)**rng.uniform(0,1,n); aa=np.radians(rng.uniform(-unghi,unghi,n)); return np.stack([rr*np.sin(aa),rr*np.cos(aa)-1],1)
def uscat(P,marg=.35):
    d=np.abs(P[:,0]-ax(P[:,1]))-lat(P[:,1]); return P[d>marg+.35*perlin(P[:,0]/.7,P[:,1]/.7,9)]
P=uscat(camp(230000,1.4,75)); pune('iarba',ib,P,rng.uniform(.75,1.7,len(P))*(1+.35*fbm(P[:,0]/3,P[:,1]/3,2,77))*(1+np.hypot(P[:,0],P[:,1])/45),.1,af=0)
for nm,f,n,dep,k in(('dandelion_01','LOD1',900,40,1.5),('celandine_01','LOD0',900,30,1.3),('periwinkle_plant','LOD1',260,30,.9),('shrub_04','LOD0',500,40,1.3),('shrub_03','LOD0',260,45,1.2)):
    c_=aduce(nm,lambda o,f=f:o.endswith(f) and 'geonodes' not in o); P=uscat(camp(n,2.4,dep),.5); P=P[fbm(P[:,0]/4,P[:,1]/4,2,len(nm))>-.05]; pune(nm,c_,P,rng.uniform(.8,1.3,len(P))*k,.1,af=0)
fe=aduce('fern_02',lambda o:o.startswith('fern_02_')); P=uscat(malpct(150,3.5,60,.5,4),.45); pune('ferigi',fe,P,rng.uniform(.6,1.25,len(P)),.12,af=0)
tu=aduce('shrub_02',lambda o:o.endswith('LOD0')); P=uscat(camp(240,14,160),2.5); pune('tufe',tu,P,rng.uniform(.5,1.2,len(P)),.05,af=0)
# ---- brazi
f0=aduce('fir_tree_01',lambda o:o in('fir_tree_01_a_LOD0','fir_tree_01_b_LOD0'),'f0');f1=aduce('fir_tree_01',lambda o:o in('fir_tree_01_a_LOD1','fir_tree_01_b_LOD1'),'f1');f2=aduce('fir_tree_01',lambda o:o in('fir_tree_01_a_LOD2','fir_tree_01_b_LOD2'),'f2')
m0=aduce('fir_sapling_medium',lambda o:o in[f'fir_sapling_medium_{k}_LOD0' for k in'abc'],'m0')
B0=np.array([(-14.5,24,.95,0),(-20,29,1.25,1),(-12.5,33,.95,2),(-26,36,1.6,0),(-19,43,1.6,1),(19,27,1.45,1),(25,33,1.8,0),(17,40,1.3,2),(30,40,1.9,1),(-31,48,2.,0),(24,50,1.7,0),(-22,55,1.7,2),(33,54,2.,1)])
pune('b0',m0,B0[:,:2],B0[:,2],.02,B0[:,3].astype(int),.02)
P=np.array([(-9.4,19),(-10.2,27),(11.5,21),(12.6,31),(-9.8,39),(11,44),(-13,52)]); pune('puieti',m0,P,rng.uniform(.35,.75,len(P)),.02,af=.02)
P=camp(1300,55,330); dp=np.abs(P[:,0]-ax(np.clip(P[:,1],0,120))); P=P[(dp>15+.14*P[:,1]+8*perlin(P[:,0]/25,P[:,1]/25,3))]; m1=aduce('fir_sapling_medium',lambda o:o in[f'fir_sapling_medium_{k}_LOD1' for k in'abc'],'m1'); pune('b1',m1,P,rng.uniform(1.1,2.2,len(P)),.02,af=.1)
n=520000; rr=np.sqrt(rng.uniform(300**2,5200**2,n));aa=np.radians(rng.uniform(-46,46,n));x=rr*np.sin(aa);y=rr*np.cos(aa); z=teren(x,y);e=4.; sl=np.hypot(teren(x+e,y)-z,teren(x,y+e)-z)/e; al=z/EX+Z0
pp=lin(-.12,.22,fbm(x/260,y/260,5,50)+.45*lin(1330,1150,al)-.75*lin(1560,1780,al)-.6*lin(.95,1.3,sl)+.22); k=rng.uniform(0,1,n)<pp; x,y,z,al=x[k],y[k],z[k],al[k]
imprastie('b2',f2,np.stack([x,y,z-.3],1),rotz(len(x),rng,.02),rng.uniform(.7,1.4,len(x))*(1-.45*lin(1450,1750,al)))
[ton(c_,1.05,1.45) for c_ in (f2,m0,m1)]
# jnepeni pe pantele alpine: dau scara muntelui
nj=260000;rr=np.sqrt(rng.uniform(350**2,3600**2,nj));aa=np.radians(rng.uniform(-47,47,nj));xj=rr*np.sin(aa);yj=rr*np.cos(aa);zj=teren(xj,yj);sj=np.hypot(teren(xj+4,yj)-zj,teren(xj,yj+4)-zj)/4;aj=zj/EX+Z0
kj=(rng.random(nj)<.55*lin(-.05,.3,fbm(xj/70,yj/70,4,71)+.35*fbm(xj/300,yj/300,2,72))*lin(1.35,.8,sj)*lin(2050,1750,aj)*lin(1350,1500,aj));xj,yj,zj=xj[kj],yj[kj],zj[kj]
imprastie('jnep',m1,np.stack([xj,yj,zj-.25],1),rotz(len(xj),rng,.1),rng.uniform(.18,.5,len(xj)));print('jnepeni',len(xj))
# ---- lumină și cameră
cer(A.get('hdr','kloofendal_48d_partly_cloudy_puresky'),0,float(A.get('cer',1)))
camera(CAM,(-.25,20,CAM[2]+float(A.get('sus',1.9))),float(A.get('mm',27)))
for o in bpy.data.objects:
    if o.type=='MESH':
        n_=o.name; o.pass_index=1 if n_=='apa' else 2 if any(k in n_ for k in('grass','fir_','fern','shrub','celand','dandel','periw')) else 0
s.view_layers[0].use_pass_object_index=True
s.world.node_tree.nodes['Mapping'].inputs['Rotation'].default_value=(0,0,math.radians(float(A.get('rot','180'))))
print('PREGATIT',round(time.time()-T0),'s, brazi',len(x)); C0,C1=(int(q) for q in A.get('cadre','0-0').split('-')); NC=int(A.get('nc',96)); nume=A.get('nume','vale')
if A.get('bord'): # numai zona apei
    s.render.use_border=True;s.render.use_crop_to_border=True;s.render.border_min_x,s.render.border_max_x,s.render.border_min_y,s.render.border_max_y=(float(q) for q in A['bord'].split(','))
for k_ in range(C0,C1+1):
    faza=k_/NC
    if k_: Za,spuma=stare(); fazabump(); APA.data.vertices.foreach_set('co',np.stack([Xa,Ya,Za],-1).astype(np.float32).ravel()); APA.data.attributes['spuma'].data.foreach_set('value',spuma.astype(np.float32).ravel()); APA.data.update()
    iesire(f'{R}/iesire/{nume}{"" if C1==0 else f"_{k_:03d}"}.exr',W,Hp,SPP); bpy.ops.render.render(write_still=True); print('cadru',k_,round(time.time()-T0),flush=True)
print('GATA',round(time.time()-T0),'s')
