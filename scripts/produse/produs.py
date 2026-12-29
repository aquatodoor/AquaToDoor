"""Produsele AquaToDoor (bidon 9 L, sticle, bax, pahar), randate cu Cycles. Unitatea: decimetrul.
Se pornește din randeaza.mts: scena= w= h= spp= etichete=dosar iesire=fișier.png capac=hex"""
import bpy,sys,math,numpy as np,os,time
from mathutils import Vector
T=time.time()
A=dict(a.split('=',1) for a in sys.argv[sys.argv.index('--')+1:]); IES=os.path.abspath(A['iesire']); W=int(A.get('w',1000));H=int(A.get('h',1250));SPP=int(A.get('spp',300)); SC=A['scena']; NAT='natura' in A; FI=os.path.dirname(os.path.abspath(A['iesire'])); D=os.path.abspath(A['etichete']).replace('\\','/').rstrip('/')
bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; s.render.engine='CYCLES'
pr=bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type='OPTIX'; pr.get_devices()
for d in pr.devices: d.use=d.type=='OPTIX'
c=s.cycles; c.device='GPU'; c.samples=SPP; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.denoising_use_gpu=True; c.use_adaptive_sampling=True; c.adaptive_threshold=.008
c.max_bounces=32;c.transmission_bounces=28;c.glossy_bounces=12;c.diffuse_bounces=4;c.transparent_max_bounces=40;c.caustics_refractive=True;c.caustics_reflective=False;c.blur_glossy=.6;c.sample_clamp_indirect=8
srgb=lambda h:tuple(((int(h[i:i+2],16)/255+.055)/1.055)**2.4 if int(h[i:i+2],16)>10 else int(h[i:i+2],16)/255/12.92 for i in(0,2,4))+(1,)
# ---- materiale
def mat(nume):
    m=bpy.data.materials.new(nume); m.use_nodes=True; return m,m.node_tree,m.node_tree.nodes,m.node_tree.links
def bsdf(nume,**k):
    m,t,n,l=mat(nume); b=n['Principled BSDF']
    for a,v in k.items(): b.inputs[a.replace('_',' ')].default_value=v
    return m
def sticla(nume,ior,cul=(1,1,1,1),asp=0,bump=None):
    m,t,n,l=mat(nume); n.clear(); o=n.new('ShaderNodeOutputMaterial'); g=n.new('ShaderNodeBsdfGlass'); g.inputs['IOR'].default_value=ior; g.inputs['Color'].default_value=cul; g.inputs['Roughness'].default_value=asp
    if bump:
        z=n.new('ShaderNodeTexNoise'); z.inputs['Scale'].default_value=bump[0]; z.inputs['Detail'].default_value=2; tc=n.new('ShaderNodeTexCoord'); l.new(tc.outputs['Object'],z.inputs['Vector']); b=n.new('ShaderNodeBump'); b.inputs['Distance'].default_value=bump[1]; l.new(z.outputs[0],b.inputs['Height']); l.new(b.outputs[0],g.inputs['Normal'])
    l.new(g.outputs[0],o.inputs[0]); return m
PET=sticla('pet',1.57,(.985,.995,1,1),0,(2.4,.02)); PETI=sticla('pet-aer',1.57,(.99,1,1,1)); PETA=sticla('pet-apa',1.178,(.975,.993,1,1)); APA=sticla('apa',1.333); PIC=sticla('picatura',1.333); STC=sticla('sticla',1.5); STA=sticla('sticla-apa',1.125)
ALB=bsdf('capac',Base_Color=srgb(A['capac'].lstrip('#')),Roughness=.33,Subsurface_Weight=.12,Subsurface_Radius=(.03,.05,.12),Coat_Weight=.15,Coat_Roughness=.25)
def eticheta_mat(f):
    m,t,n,l=mat(f); b=n['Principled BSDF']; i=n.new('ShaderNodeTexImage'); i.image=bpy.data.images.load(f'{D}/{f}'); i.interpolation='Cubic'
    g=n.new('ShaderNodeNewGeometry'); x=n.new('ShaderNodeMix'); x.data_type='RGBA'; l.new(g.outputs['Backfacing'],x.inputs[0]); l.new(i.outputs[0],x.inputs[6]); x.inputs[7].default_value=(.78,.82,.86,1); l.new(x.outputs[2],b.inputs['Base Color'])
    b.inputs['Roughness'].default_value=.34; b.inputs['Coat Weight'].default_value=.35; b.inputs['Coat Roughness'].default_value=.12
    z=n.new('ShaderNodeTexNoise'); z.inputs['Scale'].default_value=1.6; z.inputs['Detail'].default_value=3; tc=n.new('ShaderNodeTexCoord'); mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1,1,2.6); l.new(tc.outputs['Object'],mp.inputs[0]); l.new(mp.outputs[0],z.inputs['Vector']); u=n.new('ShaderNodeBump'); u.inputs['Distance'].default_value=.02; u.inputs['Strength'].default_value=.5; l.new(z.outputs[0],u.inputs['Height']); l.new(u.outputs[0],b.inputs['Normal']); return m
# ---- geometrie
def lin(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def neted(p,n=300):
    p=np.array(p,float); d=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))]; t=np.linspace(0,d[-1],n)
    m=np.zeros_like(p); h=np.diff(d); dl=np.diff(p,axis=0)/h[:,None]
    for k in(0,1):  # pante monotone: fara umflaturi
        for i in range(1,len(p)-1): a,b=dl[i-1,k],dl[i,k]; m[i,k]=0 if a*b<=0 else 2*a*b/(a+b)
        m[0,k]=dl[0,k]; m[-1,k]=dl[-1,k]
    i=np.clip(np.searchsorted(d,t,side='right')-1,0,len(h)-1); u=((t-d[i])/h[i])[:,None]; H=h[i][:,None]
    return (2*u**3-3*u**2+1)*p[i]+(u**3-2*u**2+u)*H*m[i]+(-2*u**3+3*u**2)*p[i+1]+(u**3-u**2)*H*m[i+1]
def ob(nume,v,f,m,uv=None,parinte=None,neteda=True):
    me=bpy.data.meshes.new(nume); me.from_pydata(v,[],f)
    if uv is not None:
        l=me.uv_layers.new(); idx=np.empty(len(me.loops),int); me.loops.foreach_get('vertex_index',idx); l.data.foreach_set('uv',np.asarray(uv)[idx].ravel())
    if neteda: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    me.materials.append(m); o=bpy.data.objects.new(nume,me); s.collection.objects.link(o); o.parent=parinte; return o
def rot(nume,p,m,par,n=256,fn=None,invers=False,neteda=True):
    """Suprafata de rotatie; normalele spre afara cand profilul urca."""
    p=np.asarray(p,float); th=np.arange(n)/n*2*np.pi; r=np.repeat(p[:,:1],n,1); z=np.repeat(p[:,1:],n,1); t=np.repeat(th[None],len(p),0)
    if fn: r=fn(r,z,t)
    v=np.stack([r*np.cos(t),r*np.sin(t),z],-1).reshape(-1,3); k=len(p); i,j=np.meshgrid(np.arange(k-1),np.arange(n),indexing='ij'); a=i*n+j; b=i*n+(j+1)%n; f=np.stack([a,b,b+n,a+n],-1).reshape(-1,4)
    if invers: f=f[:,::-1]
    return ob(nume,v.tolist(),f.tolist(),m,None,par,neteda)
nerv=lambda z,c,l,a:a*np.exp(-((z-c)/l)**2)
def banda(nume,r,jos,sus,m,par,n=300):
    """Eticheta: o foaie infasurata, cu suprapunere in spate si muchii putin ridicate."""
    th=np.linspace(-math.pi-.03,math.pi+.03,n); zz=np.r_[jos,np.linspace(jos+.006,sus-.006,24),sus]; t,z=np.meshgrid(th,zz); R=r+.004*np.abs(t/math.pi)**20+.0012*np.sin(t*7+z*3)
    v=np.stack([R*np.sin(t),-R*np.cos(t),z],-1).reshape(-1,3); uv=np.stack([.5+t/2/math.pi,(z-jos)/(sus-jos)],-1).reshape(-1,2); k=len(zz); i,j=np.meshgrid(np.arange(k-1),np.arange(n-1),indexing='ij'); a=i*n+j; f=np.stack([a,a+1,a+1+n,a+n],-1).reshape(-1,4)
    return ob(nume,v.tolist(),f.tolist(),m,uv,par)
def capac(par,r,h,z,gat,striuri=60):
    """Capac cu striuri, inel de siguranta prins cu puntite si gulerul gatului."""
    p=neted([(gat-.004,z+.006),(r-.016,z),(r,z+.022),(r,z+h*.5),(r-.002,z+h-.045),(r-.012,z+h-.016),(r-.04,z+h),(r*.6,z+h+.001),(r*.3,z+h+.001),(0,z+h+.001)],170)
    def fn(R,Z,t): a=lin(z+.03,z+.06,Z)*(1-lin(z+h-.06,z+h-.03,Z))*(R>r-.02); return R*(1+.013*a*np.tanh(np.sin(t*striuri)*2.5))
    rot('capac',p,ALB,par,striuri*12,fn)
    q=neted([(gat+.002,z-.007),(r-.006,z-.007),(r-.001,z-.015),(r-.002,z-.075),(r-.014,z-.088),(gat+.006,z-.088)][::-1],60); rot('inel',q,ALB,par,240)
    for k in range(10):
        a=k/10*2*math.pi+.2; bpy.ops.mesh.primitive_cube_add(size=1); o=bpy.context.object; o.scale=(.02,.022,.02); o.location=((r-.014)*math.cos(a),(r-.014)*math.sin(a),z-.006); o.rotation_euler=(0,0,a); o.data.materials.append(ALB); o.parent=par
    g=neted([(gat,z-.17),(gat+.02,z-.158),(gat+.062,z-.148),(gat+.068,z-.135),(gat+.062,z-.122),(gat+.01,z-.112),(gat,z-.1)],50); rot('guler',g,PET,par,200)
def recipient(par,corp,fn,nivel,g=.016):
    """Patru interfete: aer-PET, PET-aer (deasupra apei), PET-apa si luciul apei."""
    corp=np.asarray(corp); rot('exterior',corp,PET,par,360,fn)
    d=np.gradient(corp,axis=0); L=np.hypot(d[:,0],d[:,1])+1e-9; inn=corp+np.stack([-d[:,1],d[:,0]],-1)/L[:,None]*g; inn[:,0]=np.maximum(inn[:,0],0)
    f2=lambda R,Z,t: np.maximum(fn(R+g,Z,t)-g,0) if fn else R
    j=inn[inn[:,1]<nivel]; u=inn[inn[:,1]>=nivel]; rm=np.interp(nivel,inn[len(inn)//4:,1],inn[len(inn)//4:,0]); men=[(rm,nivel)]
    rot('apa-perete',np.r_[j,men],PETA,par,360,f2,True); rot('aer-perete',np.r_[men,u],PETI,par,360,f2,True)
    x=np.linspace(0,1,40); rot('luciu',np.stack([rm*(1-x),nivel-.035*(1-np.exp(-x*rm/.05))],-1),APA,par,360,(lambda R,Z,t:R*(f2(np.full_like(R,rm),np.full_like(R,nivel),t)/rm)))
def picaturi(par,corp,fn,n,sam,mar,ok):
    rng=np.random.default_rng(sam); corp=np.asarray(corp); w=np.hypot(*np.gradient(corp,axis=0).T)*corp[:,0]; V=[];F=[];q=0
    k=14; m=6; pos=[]
    while len(pos)<n:
        i=rng.choice(len(corp),p=w/w.sum()); z=corp[i,1]; t=rng.uniform(0,2*math.pi); r=min(mar*math.exp(rng.normal(-.35,.62)),mar*2.4)
        if not ok(z): continue
        e=1e-3; R=lambda i,t: float(fn(np.array([[corp[i,0]]]),np.array([[corp[i,1]]]),np.array([[t]]))[0,0])
        P=lambda i,t: np.array([R(i,t)*math.cos(t),R(i,t)*math.sin(t),corp[i,1]]); a=P(i,t); i2=min(i+1,len(corp)-1); tz=P(i2,t)-a; tt=P(i,t+.01)-a; nn=np.cross(tt,tz); L=np.linalg.norm(nn)
        if L<1e-9 or i2==i: continue
        nn/=L; tt/=np.linalg.norm(tt); tz=np.cross(nn,tt)
        if any((a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2<(r+b[3])**2*.9 for b in pos[-400:]): continue
        pos.append((*a,r)); lung=1+max(0,rng.normal(.05,.18)); f0=rng.uniform(0,6.28); turt=rng.uniform(.42,.62)
        for y in range(m+1):
            fi=y/m*math.pi/2
            for x in range(k):
                th=x/k*2*math.pi; rr=r*math.cos(fi)*(1+.09*math.sin(2*th+f0)+.05*math.sin(3*th+2*f0)); V.append(tuple(a+tt*rr*math.cos(th)+tz*rr*math.sin(th)*lung+nn*(r*turt*math.sin(fi)-.0015)))
        for y in range(m):
            for x in range(k): u=q+y*k+x; v=q+y*k+(x+1)%k; F.append((u,v,v+k,u+k))
        q+=(m+1)*k
    ob('picaturi',V,F,PIC,None,par)
def gol(x=0,y=0,r=0): o=bpy.data.objects.new('g',None); s.collection.objects.link(o); o.location=(x,y,0); o.rotation_euler=(0,0,r); return o
def bidon(x=0,y=0,r=0,sam=11,pic=1500):
    g=gol(x,y,r)
    p=neted([(0,.17),(.36,.15),(.62,.05),(.74,.004),(.86,0),(.97,.05),(1.025,.19),(1.03,.45),(1.03,.9),(1.025,1.5),(1.025,2.1),(1.03,2.55),(1.03,2.74),(1.0,2.93),(.91,3.12),(.74,3.3),(.52,3.45),(.34,3.55),(.258,3.62),(.236,3.69),(.232,3.76),(.23,3.98)],520)
    def fn(R,Z,t):
        R=R.copy()
        for k in(.38,.56,.74,.92,1.1): R=R-nerv(Z,k,.034,.04)*(R>.8)
        for k in(2.26,2.44): R=R-nerv(Z,k,.034,.036)
        R=np.where((Z>1.18)&(Z<2.16)&(R>.9),np.minimum(R,1.03-.012*lin(1.18,1.22,Z)*(1-lin(2.12,2.16,Z))),R)
        R=R*(1-.034*np.exp(-((Z-2.98)/.2)**2)*np.abs(np.cos(t*4))**10)          # umeri canelati
        return R*(1-.05*np.exp(-((Z-.07)/.09)**2)*np.maximum(np.cos(t*8),0)**2*(R>.3))  # talpa
    recipient(g,p,fn,3.28); banda('eticheta',1.0225,1.22,2.12,E9,g)
    capac(g,.27,.25,3.86,.232,72)
    # colierul si toarta: banda lata, cu muchii rotunjite
    rot('colier',neted([(.236,3.655),(.3,3.652),(.318,3.668),(.318,3.69),(.3,3.704),(.236,3.704)],50),ALB,g,200)
    P=[Vector(q) for q in[(-.3,0),(-.44,.05),(-.57,.2),(-.6,.42),(-.5,.62),(-.28,.71),(0,.73),(.28,.71),(.5,.62),(.6,.42),(.57,.2),(.44,.05),(.3,0)]]
    q=neted([(a.x,a.y) for a in P],240); d=np.gradient(q,axis=0); d/=np.hypot(d[:,0],d[:,1])[:,None]; k=36; th=np.arange(k)/k*2*np.pi; sup=lambda v:np.sign(v)*np.abs(v)**.55
    lat=.075+.045*np.exp(-(q[:,0]/.3)**2)*(q[:,1]>.5); gr=.026+.012*np.exp(-(q[:,0]/.3)**2)*(q[:,1]>.5); V=[]; 
    for i in range(len(q)):
        for a in th: u=gr[i]*sup(math.sin(a)); w=lat[i]*sup(math.cos(a)); V.append((q[i,0]-d[i,1]*u,w,q[i,1]+d[i,0]*u))
    F=[(i*k+j,i*k+(j+1)%k,(i+1)*k+(j+1)%k,(i+1)*k+j) for i in range(len(q)-1) for j in range(k)]; F+=[tuple(range(k))[::-1],tuple((len(q)-1)*k+j for j in range(k))]
    o=ob('toarta',V,F,ALB,None,g); o.location=(0,0,3.68); o.rotation_euler=(-.62,0,.12)
    if pic: picaturi(g,p,fn,pic,sam,.0125,lambda z:.1<z<3.45 and not 1.19<z<2.15)
    return g
FO={'1.5':(.44,3.14,(1.12,1.72),2.74),'0.5':(.33,2.08,(.72,1.18),1.76)}
def sticla_mica(f,x=0,y=0,r=0,pic=0,sam=5,par=None):
    R0,h,(j,u),niv=FO[f]; g=gol(x,y,r); g.parent=par; gt=.135
    p=neted([(0,.1),(R0*.3,.085),(R0*.52,.03),(R0*.66,0),(R0*.85,.012),(R0*.97,.07),(R0,.15),(R0,h*.17),(R0*.985,h*.3),(R0*.985,h*.5),(R0,h*.6),(R0,h*.665),(R0*.95,h*.725),(R0*.76,h*.8),(R0*.52,h*.86),(gt*1.3,h*.905),(gt*1.02,h*.93),(gt,h*.945),(gt,h)],420)
    def fn(R,Z,t):
        R=R.copy()
        for k in(.09,.135,.18,.225): R=R-nerv(Z,h*k,.02,R0*.05)*(R>R0*.8)
        for k in(.6,.64): R=R-nerv(Z,h*k,.018,R0*.045)
        R=np.where((Z>j-.03)&(Z<u+.03)&(R>R0*.8),np.minimum(R,R0*.968),R)
        return R*(1-.10*np.exp(-((Z-.03)/.09)**2)*np.maximum(np.cos(t*5),0)**2*(R>R0*.3))
    recipient(g,p,fn,niv,.011); banda('eticheta',R0*.974,j,u,E15 if f=='1.5' else E05,g,200); capac(g,.158,.165,h-.05,gt,48)
    if pic: picaturi(g,p,fn,pic,sam,.0085,lambda z:.08<z<h*.88 and not j-.03<z<u+.03)
    return g
def folie_mat():
    m,t,n,l=mat('folie'); n.clear(); o=n.new('ShaderNodeOutputMaterial'); mx=n.new('ShaderNodeMixShader'); tr=n.new('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value=(.985,.99,.995,1); gl=n.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value=.07; fr=n.new('ShaderNodeFresnel'); fr.inputs[0].default_value=1.52
    tc=n.new('ShaderNodeTexCoord'); hh=None
    for sc,st,k in(((1.1,1.1,5),2.2,.042),((7,7,1.3),1.5,.008)):
        mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=sc; l.new(tc.outputs['Object'],mp.inputs[0]); z=n.new('ShaderNodeTexNoise'); z.inputs['Scale'].default_value=st; z.inputs['Detail'].default_value=4; z.inputs['Distortion'].default_value=.8; l.new(mp.outputs[0],z.inputs['Vector']); b=n.new('ShaderNodeBump'); b.inputs['Distance'].default_value=k; l.new(z.outputs[0],b.inputs['Height'])
        if hh: l.new(hh.outputs[0],b.inputs['Normal'])
        hh=b
    l.new(hh.outputs[0],gl.inputs['Normal']); l.new(hh.outputs[0],fr.inputs['Normal']); ml=n.new('ShaderNodeMath'); ml.operation='MULTIPLY_ADD'; ml.inputs[1].default_value=1.7; ml.inputs[2].default_value=.0; ge=n.new('ShaderNodeNewGeometry'); io=n.new('ShaderNodeMapRange'); io.inputs[3].default_value=1.45; io.inputs[4].default_value=1/1.45; l.new(ge.outputs['Backfacing'],io.inputs[0]); l.new(io.outputs[0],fr.inputs[0]); lp=n.new('ShaderNodeLightPath'); cr=n.new('ShaderNodeMath'); cr.operation='SUBTRACT'; cr.inputs[0].default_value=1; l.new(lp.outputs['Is Shadow Ray'],cr.inputs[1]); l.new(fr.outputs[0],ml.inputs[0]); mu=n.new('ShaderNodeMath'); mu.operation='MULTIPLY'; l.new(ml.outputs[0],mu.inputs[0]); l.new(cr.outputs[0],mu.inputs[1]); l.new(mu.outputs[0],mx.inputs[0]); l.new(tr.outputs[0],mx.inputs[1]); l.new(gl.outputs[0],mx.inputs[2]); l.new(mx.outputs[0],o.inputs[0]); return m
def bax(x=0,y=0,r=0,sam=91):
    g=gol(x,y,r); rng=np.random.default_rng(sam); pas=.89
    for i in(-1,0,1):
        for k in(-.5,.5):
            e=rng.uniform(-.12,.12); sticla_mica('1.5',i*pas,-k*pas,-r+(i*math.pi/6+e/3 if k<0 else e),0,sam,g)
    # folia intinsa peste sticle: dreptunghi rotunjit, tras spre interior intre sticle
    pf=neted([(.3,.006),(.42,.012),(.449,.05),(.452,.2),(.450,.7),(.450,1.4),(.450,2.02),(.43,2.2),(.385,2.36),(.32,2.5),(.27,2.58),(.2,2.64)],110); n=560; a,b=pas,pas/2; per=[2*a,math.pi/2*.45,2*b,math.pi/2*.45]*2; tot=sum(per); V=[]
    fz=rng.uniform(0,20)
    for ro,z in pf:
        for q in range(n):
            u=q/n*tot; i=0
            while u>per[i] and i<7: u-=per[i]; i+=1
            f=u/per[i]; col=[(-a,-b),(a,-b),(a,b),(-a,b)]; un=[-math.pi/2,0,math.pi/2,math.pi]; h=i//2
            if i%2==0:
                c0,c1=col[h],col[(h+1)%4]; nx,ny=math.cos(un[h]),math.sin(un[h]); bx=c0[0]+(c1[0]-c0[0])*f; by=c0[1]+(c1[1]-c0[1])*f; nr=2 if h%2==0 else 1; tras=.05*math.sin(f*nr*math.pi)**2*lin(.0,.2,np.float64(z))
            else: t=un[h]+math.pi/2*f; nx,ny=math.cos(t),math.sin(t); bx,by=col[(h+1)%4]; tras=0
            w=.004*math.sin(q*.21+fz+z*2)*math.sin(z*5+fz)+.010*max(0,math.sin(q*.34+fz+2*math.sin(z*3)))**6*lin(1.95,2.4,np.float64(z)); V.append((bx+nx*(ro+.012-tras+w),by+ny*(ro+.012-tras+w),z))
    k=len(pf); F=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(k-1) for j in range(n)]; top=(k-1)*n; base=len(V); m=26
    for i in range(1,m+1):
        q=1-i/m*.97
        for j in range(n): vx,vy,vz=V[top+j]; px,py=vx*q,vy*q; V.append((px,py,vz+.02*math.sin(px*7+fz)*math.sin(py*9+1)*lin(0,.2,np.float64(1-q))+.008*math.sin(px*23+py*11)))
    for i in range(m):
        o0=top+i*n if i==0 else base+(i-1)*n; o1=base+i*n; F+=[(o0+j,o0+(j+1)%n,o1+(j+1)%n,o1+j) for j in range(n)]
    ob('folie',V,F,FOL,None,g)
    # maner: banda plata, lipita pe folie
    L=neted([(-.86,2.655),(-.62,2.66),(-.5,2.71),(-.43,3.0),(-.36,3.36),(-.2,3.56),(0,3.6),(.2,3.56),(.36,3.36),(.43,3.0),(.5,2.71),(.62,2.66),(.86,2.655)],200); d=np.gradient(L,axis=0); d/=np.hypot(d[:,0],d[:,1])[:,None]; V=[]
    for (px,pz),(dx,dz) in zip(L,d):
        for sy,o in((-1,-.006),(1,-.006),(1,.006),(-1,.006)): V.append((px-dz*o,sy*.115,pz+dx*o))
    F=[(i*4+j,i*4+(j+1)%4,i*4+4+(j+1)%4,i*4+4+j) for i in range(len(L)-1) for j in range(4)]; o=ob('maner',V,F,ALB,None,g); mo=o.modifiers.new('b','BEVEL'); mo.width=.004; mo.segments=2; o.data.shade_smooth()
    return g
def pahar(x=0,y=0,plin=.72,pic=260):
    g=gol(x,y); h=1.22; e=neted([(0,.0),(.27,0),(.31,.012),(.33,.05),(.346,.3),(.386,h*.72),(.41,h)],160); w=.022
    rot('ext',e,STC,g,256); ii=neted([(0,.13),(.2,.13),(.285,.145),(.312,.2),(.325,.34),(.386-w,h*.72),(.41-w,h)],160); nv=h*plin if plin else -1
    rot('buza',neted([(.41,h),(.408,h+.008),(.399,h+.012),(.39,h+.008),(.41-w,h)],16),STC,g,256)
    if plin:
        rm=np.interp(nv,ii[40:,1],ii[40:,0]); rot('apa',np.r_[ii[ii[:,1]<nv],[(rm,nv)]],STA,g,256,None,True); rot('int',np.r_[[(rm,nv)],ii[ii[:,1]>=nv]],STC,g,256,None,True); t=np.linspace(0,1,30); rot('luciu',np.stack([rm*(1-t),nv-.03*(1-np.exp(-t*rm/.04))],-1),APA,g,256)
        if pic: picaturi(g,e,lambda R,Z,t:R,pic,3,.0075,lambda z:.1<z<nv)
    else: rot('int',ii,STC,g,256,None,True)
    return g
E9=eticheta_mat('eticheta-9.png');E15=eticheta_mat('eticheta-15.png');E05=eticheta_mat('eticheta-05.png');FOL=folie_mat()
C=dict( # obiecte, cadru, centru, deplasare
 **{'produs-bidon':(lambda:bidon(0,0,-.08),5.35,2.13,0),
 'produs-bidon-pahar':(lambda:(bidon(-.45,.2,-.08,23),pahar(1.15,-.75)),5.55,2.13,0),
 'produs-bax':(lambda:bax(0,0,-.38),5.1,1.78,0),
 'produs-sticla-05':(lambda:sticla_mica('0.5',0,0,-.06,520),3.05,1.12,0),
 'produs-sticla-15':(lambda:sticla_mica('1.5',0,0,-.06,620,41),4.15,1.6,0),
 'oferta-birou':(lambda:(bax(-2.4,.3,.24),bax(2.4,.5,-.2,57),bidon(0,-.5,-.1,37)),7.1,2.0,0),
 'oferta-bidoane':(lambda:(bidon(-1.15,.55,.22,53),bidon(1.05,-.45,-.2)),6.6,2.15,0),
 'sanatate':(lambda:(pahar(-.42,-.15,.74),sticla_mica('0.5',.62,.25,-.1,300)),3.9,.7,0),
 'banner-bidon':(lambda:(bidon(-.35,.1,-.1,29),pahar(1.3,-.7)),5.6,1.9,.5),
 'banner-bax':(lambda:(bax(-1.6,.35,.2),bax(1.65,-.3,-.34,73)),5.6,1.9,.5),
 **{f'erou-{n}':(lambda:bidon(0,0,-.08),6,1.5,0) for n in('inalt','lat','panoramic')},
 'pahar-gol':(lambda:pahar(0,0,0,0),1.55,.63,0)})
f,cad,cen,dep=C[SC]
if NAT:
    sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import decor; B=decor.porneste(A['natura']); cad,cen,dep,CFG=decor.scene(FI)[SC]
f()
if NAT: CADRU=decor.natura(CFG)
else:
    # ---- platoul: hartie de studio bleu, curbata in spate
    fund=srgb(A.get('fund','cfe8ee')); mp,t,n,l=mat('platou'); b=n['Principled BSDF']; b.inputs['Base Color'].default_value=fund; b.inputs['Roughness'].default_value=.3; b.inputs['Specular IOR Level'].default_value=.35; b.inputs['Coat Weight'].default_value=.25; b.inputs['Coat Roughness'].default_value=.08
    q=neted([(-14,0),(4,0),(7,.15),(10,1.3),(11.6,4),(12,8),(12,22)],80); ob('platou',[(x,y,z) for y,z in q for x in(-40,40)],[(2*i,2*i+1,2*i+3,2*i+2) for i in range(len(q)-1)],mp)
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=srgb('dfeef4'); w.node_tree.nodes['Background'].inputs[1].default_value=float(A.get('amb',.26))
# ---- lumini
def lum(p,tinta,lx,ly,put,cul=(1,1,1),raza=0):
    a=bpy.data.lights.new('l','AREA'); a.shape='RECTANGLE'; a.size=lx; a.size_y=ly; a.energy=put; a.color=cul; o=bpy.data.objects.new('l',a); s.collection.objects.link(o); o.location=p; o.rotation_euler=(Vector(tinta)-Vector(p)).to_track_quat('-Z','Y').to_euler(); return o
k=float(A.get('k',.55 if NAT else 1))
lum((-7.5,-3.5,6.5),(0,0,1.6),4.5,6,1000*k,(1,.985,.96)); lum((6.8,1.5,4.2),(0,0,1.9),1.1,6.5,330*k,(.95,.98,1)); lat=max(1,cad*W/H/6.2); lum((-3.5*lat**.5,6.2,7.5),(0,0,1.5),6*lat,3,520*k*lat); lum((-dep*cad,3,11),(-dep*cad,9,3),14*lat*1.4,4,700*k*lat*1.4)
def steag(x,y,z,lx,lz,r):
    o=ob('steag',[(-lx/2,0,-lz/2),(lx/2,0,-lz/2),(lx/2,0,lz/2),(-lx/2,0,lz/2)],[(0,1,2,3)],bsdf('negru',Base_Color=(.01,.015,.02,1),Roughness=.9)); o.location=(x,y,z); o.rotation_euler=(0,0,r); o.visible_camera=False; o.visible_shadow=False; o.visible_diffuse=False
ls=cad*max(1,W/H*.62)
if not NAT or W<H: steag(-ls*1.05,1.6,2.4,1.5,6,1.1); steag(ls*1.05,2.4,2.4,1.5,6,-1.1)  # pe cadrele late s-ar oglindi în apă
# ---- camera
asp=W/H; dist=17; cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); s.collection.objects.link(co); s.camera=co; cam.sensor_fit='VERTICAL'; cam.sensor_height=24; cam.lens=24*dist/cad; el=math.radians(4.4 if NAT else 5.5); co.location=(0,-dist*math.cos(el),cen+dist*math.sin(el)); co.rotation_euler=(math.pi/2-el,0,0); cam.shift_x=-dep*(W/H if W/H<1 else 1)*1.0 if dep else 0
cam.dof.use_dof=True; cam.dof.focus_distance=dist-.7; cam.dof.aperture_fstop=float(A.get('fs',.5*max(1,(6.6/cad)**1.4) if NAT else 1.6))
s.render.resolution_x=W; s.render.resolution_y=H; s.render.resolution_percentage=100; s.view_settings.view_transform='Khronos PBR Neutral'; s.view_settings.exposure=float(A.get('ev',0)); s.render.image_settings.file_format='PNG'; s.render.image_settings.color_depth='16'; s.render.filepath=os.path.abspath(IES).replace('\\','/')
if NAT: decor.stralucire()
print('PREGATIT',round(time.time()-T),'s',flush=True); 
if A.get('bord'): s.render.use_border=True; s.render.use_crop_to_border=True; s.render.border_min_x,s.render.border_max_x,s.render.border_min_y,s.render.border_max_y=(float(q) for q in A['bord'].split(','))
if A.get('straturi'): decor.straturi()
if A.get('cadre'): # filmul: fiecare al `din`-lea cadru, începând cu primul cerut
    a,b,din=(int(q) for q in A['cadre'].split('-')); s.render.use_persistent_data=True
    for q in range(a,b,din):
        CADRU(q); s.render.filepath=IES.replace('\\','/')[:-4]+f'_{q:03d}.png'; bpy.ops.render.render(write_still=True); print('cadru',q,round(time.time()-T),flush=True)
else: bpy.ops.render.render(write_still=True)
print('GATA',round(time.time()-T),'s',flush=True)
